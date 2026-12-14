import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export type PagePlaceholderProps = {
  title: string;
  description: string;
  nextTask: string;
  eyebrow?: string;
};

export function PagePlaceholder({
  title,
  description,
  nextTask,
  eyebrow = "Protected area",
}: PagePlaceholderProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="max-w-2xl">
        <Badge variant="neutral">{eyebrow}</Badge>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-stone-950">
          {title}
        </h1>
        <p className="mt-2 text-stone-600">{description}</p>
      </div>

      <Card className="mt-8 border-dashed">
        <CardContent className="py-10 text-center">
          <p className="text-sm font-semibold text-stone-800">
            This area is scaffolded and ready for its feature.
          </p>
          <p className="mt-1 text-sm text-stone-500">
            Planned for task {nextTask}.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
