import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AddButton({ onClick, label = "Add", className }) {
  return (
    <Button onClick={onClick} className={className ?? "rounded-full px-4"}>
      <Plus className="mr-1.5 h-4 w-4" /> {label}
    </Button>
  );
}