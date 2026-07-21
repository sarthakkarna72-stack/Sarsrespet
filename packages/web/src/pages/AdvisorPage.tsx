import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { PageContainer } from '../components/layout/PageContainer';
import { Sparkles } from 'lucide-react';

export default function AdvisorPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Advisor"
        description="Ask questions about your business and get intelligent answers."
      />
      <div className="mt-6">
        <Card>
          <div className="flex items-center gap-3">
            <Sparkles className="h-8 w-8 text-blue-500" />
            <div>
              <h2 className="text-lg font-semibold">AI Executive Assistant</h2>
              <p className="text-sm text-gray-500">
                Coming soon. Ask questions like &quot;How many leads today?&quot; or &quot;Which marketing source performed best?&quot;
              </p>
            </div>
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}
