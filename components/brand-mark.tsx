import Image from "next/image";
type BrandMarkProps = {
  size?: "sm" | "md";
  showTagline?: boolean;
  edition?: string;
};

export function BrandMark({

}: BrandMarkProps) {


  return (
    <span className="flex min-w-0 items-center gap-1">
      <Image
        src="/logo.png"
        alt="FreshersOrbit"
        width={100}
        height={100}
        priority
        className="h-8 w-8 object-contain scale-100"
      />

      <span className="flex min-w-0 flex-col">
        <span className="flex items-baseline gap-1.5 text-[17px] leading-tight font-semibold tracking-tight text-charcoal">
          <span>
            Freshers<span className="font-bold text-forest">Orbit</span>
          </span>
        </span>

      </span>
    </span>
  );
}
