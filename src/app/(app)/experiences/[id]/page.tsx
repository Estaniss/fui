import { ExperienceDetail } from '@/components/experiences/experience-detail';
export default async function ExperienceDetailPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <ExperienceDetail id={id} />; }
