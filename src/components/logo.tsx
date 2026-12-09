import Image from "next/image";

/** Logo oficial de Vinoteca Florio, en blanco. */
export function Logo({ size = 48 }: { size?: number }) {
  return (
    <Image
      src="/logo-florio-blanco.png"
      alt="Vinoteca Florio"
      width={size}
      height={size}
      priority
      unoptimized
      className="select-none"
    />
  );
}
