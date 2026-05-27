import { useState, useEffect } from "react";
import { Check, CreditCard, Smartphone, Building2, RefreshCw } from "lucide-react";
import { paymentsAPI, subscriptionAPI } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { useRole } from "@/contexts/RoleContext";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import { formatINR } from "../../lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function SubscriptionsPage() {
  const { user, refreshUser, setUser, setRole } = useRole();
  const [plans, setPlans]     = useState([]);
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(null);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [paymentError, setPaymentError] = useState("");

  const load = async () => {
    setLoading(true);
    try { setPlans(await subscriptionAPI.getPlans()); }
    catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const currentPlan = user?.plan || user?.subscription?.plan;

  const methodToRazorpayConfig = (method) => {
    // Razorpay "method" config is best-effort; if it fails, checkout still works.
    return {
      card: method === "card",
      upi: method === "upi",
      netbanking: method === "netbanking",
      wallet: method === "wallet",
    };
  };

  const handlePay = async (planId, planName, chosenPaymentMethod = "upi") => {
    if (!user?._id) {
      toast({ title: "Error", description: "User not found", variant: "destructive" });
      return;
    }
    setPaying(planId);
    setPaymentError("");
    let checkoutOpened = false;
    try {
      const checkout = await paymentsAPI.subscriptionCheckout(planId);

      const loaded = await loadRazorpayScript();
      if (!loaded) throw new Error("Failed to load Razorpay checkout");

      if (!checkout?.razorpay?.orderId) {
        throw new Error(checkout?.message || "Failed to initialize Razorpay order");
      }

      await new Promise((resolve, reject) => {
        const options = {
          key: checkout.razorpay.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
          amount: checkout.razorpay.amount,
          currency: checkout.razorpay.currency || "INR",
          name: user?.company?.name || "Event Management",
          description: `${planName} Subscription`,
          order_id: checkout.razorpay.orderId,
          handler: async function (response) {
            try {
              const confirm = await paymentsAPI.confirmSubscription({
                transactionId: checkout.transactionId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                paymentMethod: chosenPaymentMethod,
              });
              // Update UI immediately from response (then re-fetch to be safe).
              if (confirm?.user) {
                setUser(confirm.user);
                if (confirm.user.role) setRole(confirm.user.role);
              }
              await refreshUser();
              resolve();
            } catch (err) {
              reject(err);
            }
          },
          prefill: {
            name: user?.name || "",
            email: user?.email || "",
            contact: user?.phone || "",
          },
          method: methodToRazorpayConfig(chosenPaymentMethod),
          theme: { color: "#0f766e" },
          modal: {
            ondismiss: function () {
              reject(new Error("Payment cancelled"));
            },
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.on("payment.failed", function (resp) {
          reject(new Error(resp?.error?.description || "Payment failed"));
        });
        // Close our dialog right before opening Razorpay checkout.
        // If the backend fails, we keep the dialog open and show the error here.
        if (!checkoutOpened) {
          checkoutOpened = true;
          setPaymentDialogOpen(false);
        }
        rzp.open();
      });

      toast({ title: "✅ Payment Successful", description: `${planName} is now your current plan.` });
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
      if (!checkoutOpened) setPaymentError(e.message || "Payment failed");
    }
    finally { setPaying(null); }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-lg border bg-card/50 px-4 py-3">
        <Breadcrumb><BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink asChild><Link to="/dashboard">Dashboard</Link></BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator/>
          <BreadcrumbItem><BreadcrumbPage>Subscriptions</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList></Breadcrumb>
        <div className="flex items-center justify-between mt-1">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">Subscription Plans</h1>
          </div>
        </div>
      </div>

      {currentPlan && (
        <div className="rounded-lg border bg-green-50 dark:bg-green-950/20 px-4 py-3 text-sm text-green-700 dark:text-green-400">
          You are currently on the <strong>{typeof currentPlan === "object" ? currentPlan.name : currentPlan}</strong> plan.
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-40 text-muted-foreground"><RefreshCw className="h-5 w-5 animate-spin mr-2"/>Loading plans…</div>
      ) : plans.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">No subscription plans available. Contact your administrator.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {plans.map(p => {
            const isCurrentPlan = currentPlan && (typeof currentPlan === "object" ? currentPlan._id : currentPlan) === p._id ||
                                  currentPlan && (typeof currentPlan === "object" ? currentPlan.name : currentPlan)?.toLowerCase() === p.name?.toLowerCase();
            return (
              <div key={p._id} className={` rounded-2xl border overflow-hidden hover:shadow-lg transition-shadow ${isCurrentPlan ? "border-primary ring-2 ring-primary/20" : "border-slate-200"}`}>
                <div className={`p-6 ${isCurrentPlan ? "bg-primary/5" : "bg-slate"}`}>
                  <div className="flex items-center justify-between">
                    <p className="font-black text-lg text-slate-800">{p.name}</p>
                    {isCurrentPlan && <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">Current</span>}
                  </div>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className={`text-3xl font-black ${isCurrentPlan ? "text-primary" : "text-slate-700"}`}>
                      {p.price ? `${formatINR(Number(p.price))}` : "Free"}
                    </span>
                    {p.price && <span className="text-slate-400 text-sm">/mo</span>}
                  </div>
                  {p.description && <p className="text-xs text-slate-500 mt-1">{p.description}</p>}
                </div>
                <div className="p-6">
                  <ul className="space-y-2.5 mb-6">
                    {(p.features||[]).map((f,i) => (
                      <li key={i} className="flex items-center gap-2.5">
                        <Check size={14} className="text-primary flex-shrink-0" strokeWidth={2.5}/>
                        <span className="text-sm text-slate-600">{f}</span>
                      </li>
                    ))}
                    {(p.features||[]).length === 0 && (
                      <li className="text-sm text-slate-400">Basic features included</li>
                    )}
                  </ul>
                  <Button
                    className="w-full"
                    disabled={isCurrentPlan || paying === p._id}
                    variant={isCurrentPlan ? "outline" : "default"}
                    onClick={() => {
                      if (isCurrentPlan) return;
                      setSelectedPlan({ id: p._id, name: p.name });
                      setPaymentMethod("upi");
                      setPaymentDialogOpen(true);
                    }}
                  >
                    {paying === p._id ? "Processing payment…" : isCurrentPlan ? "Current Plan" : "Pay & Activate"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Payment Method Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Pay & Activate</DialogTitle>
            <DialogDescription>
              Choose how you want to pay. You will continue to the secure Razorpay checkout.
            </DialogDescription>
          </DialogHeader>

          {selectedPlan && (
            <div className="space-y-4">
              <div className="rounded-xl border bg-card/50 p-4">
                {(() => {
                  const p = plans.find((x) => x._id === selectedPlan.id);
                  return (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Selected Plan</p>
                          <p className="text-lg font-bold">{selectedPlan.name}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">Amount</p>
                          <p className="text-lg font-bold">
                            {!p ? "—" : p.price ? `${formatINR(Number(p.price))}` : "Free"}
                          </p>
                        </div>
                      </div>
                      {p && (
                        <div className="mt-3 pt-3 border-t space-y-1.5 text-sm text-muted-foreground">
                          <div className="flex justify-between"><span>Events:</span><span className="font-medium text-foreground">{p.eventLimit === 0 ? "Unlimited" : p.eventLimit}</span></div>
                          <div className="flex justify-between"><span>Users:</span><span className="font-medium text-foreground">{p.userLimit}</span></div>
                          <div className="flex justify-between"><span>Storage:</span><span className="font-medium text-foreground">{p.storageLimitGB}GB</span></div>
                          {(p.features || []).length > 0 && (
                            <div className="pt-1">
                              <p className="text-xs font-medium mb-1">Features:</p>
                              <ul className="space-y-1">
                                {p.features.map((f, i) => (
                                  <li key={i} className="flex items-center gap-1.5">
                                    <Check size={12} className="text-primary flex-shrink-0" strokeWidth={2.5}/>
                                    <span className="text-xs">{f}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              <div className="space-y-2">
                <Label>Payment Method</Label>
                <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="grid gap-2">
                  <div className="flex items-center gap-3 rounded-lg border p-3">
                    <RadioGroupItem value="card" id="pm-card" />
                    <Label htmlFor="pm-card" className="flex items-center gap-2 cursor-pointer">
                      <CreditCard className="h-4 w-4" /> Card
                    </Label>
                  </div>
                  <div className="flex items-center gap-3 rounded-lg border p-3">
                    <RadioGroupItem value="upi" id="pm-upi" />
                    <Label htmlFor="pm-upi" className="flex items-center gap-2 cursor-pointer">
                      <Smartphone className="h-4 w-4" /> UPI (PhonePe / GPay)
                    </Label>
                  </div>
                  <div className="flex items-center gap-3 rounded-lg border p-3">
                    <RadioGroupItem value="netbanking" id="pm-net" />
                    <Label htmlFor="pm-net" className="flex items-center gap-2 cursor-pointer">
                      <Building2 className="h-4 w-4" /> NetBanking
                    </Label>
                  </div>
                  <div className="flex items-center gap-3 rounded-lg border p-3">
                    <RadioGroupItem value="wallet" id="pm-wallet" />
                    <Label htmlFor="pm-wallet" className="flex items-center gap-2 cursor-pointer">
                      <Check className="h-4 w-4" /> Wallet
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {paymentError && (
                <div className="rounded-xl border border-red-200 bg-red-50/50 p-3 text-sm text-red-700">
                  {paymentError}
                </div>
              )}

              {paying && !paymentError && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Redirecting to Razorpay secure checkout...
                </div>
              )}

              <DialogFooter className="gap-2 sm:gap-0">
                <Button variant="outline" onClick={() => setPaymentDialogOpen(false)} disabled={paying !== null}>
                  Cancel
                </Button>
                <Button
                  onClick={async () => {
                    if (!selectedPlan) return;
                    await handlePay(selectedPlan.id, selectedPlan.name, paymentMethod);
                  }}
                  disabled={!selectedPlan || paying !== null}
                >
                  {paying ? "Processing…" : "Continue to Pay"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
