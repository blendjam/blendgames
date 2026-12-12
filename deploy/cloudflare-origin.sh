#!/usr/bin/env bash
# Lets only Cloudflare reach this server's web ports, and has nginx take the visitor's address from Cloudflare.
# Runs on the server as root:   ssh oci 'sudo bash -s' < deploy/cloudflare-origin.sh
# Run it again when Cloudflare changes its address list (https://www.cloudflare.com/ips/): it replaces its own rules.
#
#   ssh (22)          open to everyone (ssh can't go through Cloudflare's proxy)
#   http/https        Cloudflare's addresses only, so nobody can reach the sites without going through Cloudflare
#   everything else   dropped: the game servers (insider :3001, kodewords :8080) and rpcbind (:111) were open to the
#                     internet; the games still work through nginx at oci.sanketlamsal.com.np
#
# Safety net: the rules from before this run come back by themselves after ROLLBACK_MINUTES (default 10) unless,
# from a NEW ssh session (proof you can still get in), you run:   sudo systemctl stop cf-firewall-rollback.timer
set -euo pipefail

ROLLBACK_MINUTES="${ROLLBACK_MINUTES:-10}"
STATE=/root/cf-firewall
REALIP=/etc/nginx/conf.d/cloudflare-realip.conf

[ "$(id -u)" = 0 ] || { echo "run as root (sudo)" >&2; exit 1; }

# ---------------------------------------------------------------- Cloudflare's addresses
v4=$(curl -fsS --max-time 20 https://www.cloudflare.com/ips-v4)
v6=$(curl -fsS --max-time 20 https://www.cloudflare.com/ips-v6)
v4=$(printf '%s\n' "$v4" | grep -E '^[0-9]{1,3}(\.[0-9]{1,3}){3}/[0-9]{1,2}$' || true)
v6=$(printf '%s\n' "$v6" | grep -Ei '^[0-9a-f:]+/[0-9]{1,3}$' || true)
n4=$(printf '%s\n' "$v4" | grep -c . || true)
n6=$(printf '%s\n' "$v6" | grep -c . || true)
# An empty or broken list would shut the sites off: stop before touching anything.
if [ "$n4" -lt 10 ] || [ "$n6" -lt 5 ]; then
  echo "Cloudflare's address list looks wrong ($n4 IPv4, $n6 IPv6 ranges): nothing changed." >&2
  exit 1
fi
echo "Cloudflare ranges: $n4 IPv4, $n6 IPv6"

# ---------------------------------------------------------------- nginx: the visitor's real address
# Every request now comes from a Cloudflare address, so the wrong-password limits (admin login, infographinx Delete)
# would count Cloudflare's servers instead of people. Cloudflare puts the visitor's address in CF-Connecting-IP;
# only Cloudflare can connect, so that header can be trusted.
tmp=$(mktemp)
{
  echo "# Written by deploy/cloudflare-origin.sh: requests come through Cloudflare, which puts the visitor's address in CF-Connecting-IP."
  printf '%s\n' "$v4" "$v6" | sed 's/^/set_real_ip_from /; s/$/;/'
  echo "real_ip_header CF-Connecting-IP;"
} > "$tmp"
had_realip=0; [ -f "$REALIP" ] && { cp "$REALIP" "$REALIP.bak"; had_realip=1; }
install -m 644 "$tmp" "$REALIP"; rm -f "$tmp"
if ! nginx -t 2>/dev/null; then
  if [ "$had_realip" = 1 ]; then mv "$REALIP.bak" "$REALIP"; else rm -f "$REALIP"; fi
  nginx -t
  echo "nginx rejected $REALIP: put back, nothing else changed." >&2
  exit 1
fi
rm -f "$REALIP.bak"
systemctl reload nginx
echo "nginx: real visitor address from CF-Connecting-IP"

# ---------------------------------------------------------------- firewall
mkdir -p "$STATE"; chmod 700 "$STATE"
iptables-save  > "$STATE/before.v4"
ip6tables-save > "$STATE/before.v6"
# The very first rules, kept once, for reference.
[ -f "$STATE/original.v4" ] || cp "$STATE/before.v4" "$STATE/original.v4"
[ -f "$STATE/original.v6" ] || cp "$STATE/before.v6" "$STATE/original.v6"

systemctl stop cf-firewall-rollback.timer 2>/dev/null || true
systemctl reset-failed cf-firewall-rollback.service cf-firewall-rollback.timer 2>/dev/null || true
if [ "$ROLLBACK_MINUTES" -gt 0 ]; then
  systemd-run --quiet --unit=cf-firewall-rollback --on-active="${ROLLBACK_MINUTES}min" /bin/sh -c \
    "iptables-restore < $STATE/before.v4; ip6tables-restore < $STATE/before.v6; netfilter-persistent save"
  echo "rollback armed: the old rules return in $ROLLBACK_MINUTES minutes unless you stop cf-firewall-rollback.timer"
fi

apply() { # apply <iptables|ip6tables> <icmp protocol> <ranges>
  local T=$1 icmp=$2 ranges=$3
  # INPUT's policy stays ACCEPT and the last rule drops: flushing INPUT never locks anyone out, even midway.
  $T -P INPUT ACCEPT
  $T -F INPUT
  $T -N CF-WEB 2>/dev/null || $T -F CF-WEB
  while read -r r; do $T -A CF-WEB -s "$r" -j ACCEPT; done <<< "$ranges"
  $T -A CF-WEB -j DROP

  $T -A INPUT -i lo -j ACCEPT
  $T -A INPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
  $T -A INPUT -m conntrack --ctstate INVALID -j DROP
  $T -A INPUT -p "$icmp" -j ACCEPT
  $T -A INPUT -p tcp --dport 22 -j ACCEPT
  $T -A INPUT -p tcp -m multiport --dports 80,443 -j CF-WEB
  $T -A INPUT -j DROP
}
apply iptables  icmp      "$v4"
apply ip6tables ipv6-icmp "$v6"
netfilter-persistent save >/dev/null 2>&1 || { iptables-save > /etc/iptables/rules.v4; ip6tables-save > /etc/iptables/rules.v6; }
echo "firewall: ssh open, 80/443 from Cloudflare only, everything else dropped (saved for reboots)"
