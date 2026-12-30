import { Heart, Star, Coffee } from "lucide-react";
import type { Reaction } from "@storypointer/contracts";
export function Prop({ kind }: { kind: Reaction["kind"] }) {
  const Icon = { star: Star, heart: Heart, coffee: Coffee }[kind];
  return (
    <Icon
      aria-hidden="true"
      color="#193d32"
      fill={{ star: "#ffca59", heart: "#ef8f81", coffee: "#bd9268" }[kind]}
      size={23}
    />
  );
}
