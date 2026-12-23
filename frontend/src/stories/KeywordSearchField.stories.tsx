import type { Meta, StoryObj } from '@storybook/react-vite';
import { KeywordSearchField } from '../components/KeywordSearchField/KeywordSearchField';
import { useKeywordSearch } from '../lib/search/useKeywordSearch';

const meta = {
  title: 'Shared/Keyword Search Field',
  component: KeywordSearchField,
  args: {
    className: '',
    label: 'Search cards',
    placeholder: 'Search name, artist, or card text…',
    search: { value: '', error: '', setValue: () => {} },
  },
  decorators: [(Story) => <div style={{ width: 'min(32rem, 90vw)' }}><Story /></div>],
} satisfies Meta<typeof KeywordSearchField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  render: function Render(args) {
    const search = useKeywordSearch();
    return <KeywordSearchField {...args} search={search} />;
  },
};

export const UnfinishedPhrase: Story = {
  args: { search: { value: '"teammate avoid', error: 'Close the quote or check the escape inside it.', setValue: () => {} } },
};
