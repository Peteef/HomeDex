import { Section } from '../../components/section/Section.tsx';
import { useText } from '../../locales/index.ts';

export const ChartPage = () => {
  const text = useText('chart');
  return <Section heading={text.title} />;
};
