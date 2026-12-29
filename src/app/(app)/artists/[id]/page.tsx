import { ArtistProfile } from '@/components/artists/artist-profile';

export default async function ArtistProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ArtistProfile id={id} />;
}
