import { SafarSaathiApp } from '@/components/SafarSaathiApp';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const googleMapsApiKey =
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    '';

  return <SafarSaathiApp googleMapsApiKey={googleMapsApiKey} />;
}
