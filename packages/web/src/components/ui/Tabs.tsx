import * as RadixTabs from '@radix-ui/react-tabs';
import { cn } from '../../lib/utils';

interface TabsProps {
  defaultValue: string;
  tabs: { value: string; label: string; content: React.ReactNode }[];
  className?: string;
}

export function Tabs({ defaultValue, tabs, className }: TabsProps) {
  return (
    <RadixTabs.Root defaultValue={defaultValue} className={cn(className)}>
      <RadixTabs.List>
        {tabs.map((tab) => (
          <RadixTabs.Trigger key={tab.value} value={tab.value}>
            {tab.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {tabs.map((tab) => (
        <RadixTabs.Content key={tab.value} value={tab.value}>
          {tab.content}
        </RadixTabs.Content>
      ))}
    </RadixTabs.Root>
  );
}
