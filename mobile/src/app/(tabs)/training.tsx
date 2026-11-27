import { SectionScreen } from '@/components/navigation/SectionScreen';
import { strings } from '@/i18n/es';

export default function TrainingScreen(): React.JSX.Element {
  const section = strings.sections.training;
  return (
    <SectionScreen
      sectionKey="training"
      title={section.title}
      emptyIcon="training"
      emptyTitle={section.emptyTitle}
      emptyDescription={section.emptyDescription}
      emptyActionLabel={section.emptyAction}
      emptyActionHref="/log/workout"
      secondaryLabel={section.secondaryLink}
      secondaryHref="/training/routines"
    />
  );
}
