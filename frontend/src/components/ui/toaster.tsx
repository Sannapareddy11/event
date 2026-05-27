import { useToast } from "@/hooks/use-toast";
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "@/components/ui/toast";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

export function Toaster() {
  const { toasts } = useToast();

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        const titleStr = typeof title === "string" ? title : "";
        const inferredVariant =
          props.variant ??
          (titleStr.includes("✅")
            ? "success"
            : titleStr.toLowerCase().includes("error") || titleStr.toLowerCase().includes("failed")
              ? "destructive"
              : "default");

        const Icon = inferredVariant === "success" ? CheckCircle2 : inferredVariant === "destructive" ? AlertCircle : Info;

        return (
          <Toast key={id} {...props} variant={inferredVariant}>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 h-9 w-9 rounded-lg bg-foreground/5 flex items-center justify-center">
                <Icon className="h-5 w-5" />
              </div>

              <div className="grid gap-1">
                {title && <ToastTitle>{title}</ToastTitle>}
                {description && <ToastDescription>{description}</ToastDescription>}
              </div>
            </div>
            {action}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
