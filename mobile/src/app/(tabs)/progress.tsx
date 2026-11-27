import { SectionScreen } from '@/components/navigation/SectionScreen';
import { strings } from '@/i18n/es';

export default function ProgressScreen(): React.JSX.Element {
  const section = strings.sections.progress;
  return (
    <SectionScreen
      sectionKey="progress"
      title={section.title}
      emptyIcon="progress"
      emptyTitle={section.emptyTitle}
      emptyDescription={section.emptyDescription}
      emptyActionLabel={section.emptyAction}
      emptyActionHref="/log/weight"
      secondaryLabel={section.secondaryLink}
      secondaryHref="/progress/measurements"
    />
  );
}
