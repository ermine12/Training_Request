import Image from 'next/image';

export default function SSGILogo() {
  return (
    <div className="absolute inset-0 flex items-center justify-center z-10 p-6 sm:p-10">
      <Image src="/logo-transparent.png" width={501} height={498} sizes="160px" alt="SSGI Logo"
        className="w-full h-full object-contain drop-shadow-2xl" />
    </div>
  );
}
