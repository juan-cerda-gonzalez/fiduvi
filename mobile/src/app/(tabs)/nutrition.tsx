import { SectionScreen } from '@/components/navigation/SectionScreen';
import { strings } from '@/i18n/es';

export default function NutritionScreen(): React.JSX.Element {
  const section = strings.sections.nutrition;
  return (
    <SectionScreen
      sectionKey="nutrition"
      title={section.title}
      emptyIcon="nutrition"
      emptyTitle={section.emptyTitle}
      emptyDescription={section.emptyDescription}
      emptyActionLabel={section.emptyAction}
      emptyActionHref="/log/meal"
      secondaryLabel={section.secondaryLink}
      secondaryHref="/nutrition/history"
    />
  );
}
