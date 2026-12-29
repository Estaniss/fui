import { ExperienceForm } from '@/components/experiences/experience-form';
export default async function NewExperiencePage({ searchParams }: { searchParams: Promise<{ type?: string }> }) { const params = await searchParams; return <ExperienceForm initialType={params.type === 'event' ? 'event' : 'show'} />; }
