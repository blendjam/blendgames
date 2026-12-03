import { HouseIcon } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { usePageTitle } from "@/lib/hooks";
import { Mascot } from "@/components/ui/Brand";
import { Orb, Star3D } from "@/components/ui/Decor";

export default function NotFoundPage({ message }: { message?: string }) {
  usePageTitle("Not found");
  return (
    <section className="relative grid min-h-[80vh] place-items-center overflow-hidden px-6 pt-32 pb-24 text-center">
      <div className="bg-sunburst animate-spin-slow absolute top-1/2 left-1/2 h-[1600px] w-[1600px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ maskImage: "radial-gradient(circle, black 10%, transparent 45%)" }} />
      <Orb className="animate-float top-40 left-[18%] h-16 w-16" />
      <Star3D className="animate-float right-[20%] bottom-32 h-12 w-12" rotate={20} />
      <div className="relative">
        <p className="font-display text-[clamp(6rem,20vw,12rem)] leading-none font-bold text-sun drop-shadow-[0_8px_0_var(--color-sun-deep)]">
          4<span className="inline-block animate-wiggle">0</span>4
        </p>
        <Mascot hop className="mx-auto -mt-6 h-36 w-auto" />
        <h1 className="mt-6 text-4xl font-bold">Oops! This jar is empty.</h1>
        <p className="mx-auto mt-3 max-w-md text-lg text-white/75">{message || "The page you're looking for got eaten. Probably by a strawberry."}</p>
        <Link to="/" className="btn btn-lg mt-8">
          <HouseIcon weight="fill" size={22} aria-hidden /> Take me home
        </Link>
      </div>
    </section>
  );
}
