import { Section } from '../../components/section/Section.tsx';
import { useText } from '../../locales/index.ts';

export const EntriesPage = () => {
  const text = useText('entries');
  return <Section heading={text.title} />;
};
