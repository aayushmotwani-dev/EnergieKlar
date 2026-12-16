import { type ReactNode } from "react";
import { ArrowRight } from "lucide-react";

export function Primary({
  children,
  click,
}: {
  children: ReactNode;
  click?: () => void;
}) {
  return (
    <button
      className="primary"
      type={click ? "button" : "submit"}
      onClick={click}
    >
      {children}
      <ArrowRight size={17} />
    </button>
  );
}
