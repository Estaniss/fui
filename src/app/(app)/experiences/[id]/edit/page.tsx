import { ExperienceForm } from '@/components/experiences/experience-form';
export default async function EditExperiencePage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <ExperienceForm experienceId={id} />; }
