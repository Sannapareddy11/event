import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Crown, Zap, Building2 } from "lucide-react";
import { subscriptionAPI } from "@/lib/api";
import { toast } from "@/hooks/use-toast";

export default function UpgradePlanModal({ open, onOpenChange, currentPlan, userRole, onUpgrade }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [upgrading, setUpgrading] = useState(false);

  useEffect(() => {
    if (open && userRole) {
      loadPlans();
    }
  }, [open, userRole]);

  const loadPlans = async () => {
    setLoading(true);
    try {
      const data = await subscriptionAPI.getPlansByRole(userRole);
      console.log("📋 All plans from API:", data);
      console.log("👤 User role:", userRole);
      console.log("📋 Current plan:", currentPlan);
      // Filter out the current plan and free plans
      const filteredPlans = data.filter(plan =>
        plan._id !== currentPlan?._id && plan.price > 0
      );
      setPlans(filteredPlans);
      console.log("📋 Available upgrade plans:", filteredPlans);
    } catch (error) {
      console.error("❌ Error loading plans:", error);
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async () => {
    if (!selectedPlan) return;
    setUpgrading(true);
    try {
      // For now, just call the onUpgrade callback with the selected plan
      // In production, this would integrate with Razorpay payment flow
      await onUpgrade(selectedPlan);
      onOpenChange(false);
    } catch (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setUpgrading(false);
    }
  };

  const getPlanIcon = (planName) => {
    if (planName.toLowerCase().includes("free")) return <Zap className="h-5 w-5" />;
    if (planName.toLowerCase().includes("enterprise")) return <Crown className="h-5 w-5" />;
    return <Building2 className="h-5 w-5" />;
  };

  const getPlanBadgeColor = (planName) => {
    if (planName.toLowerCase().includes("free")) return "bg-gray-100 text-gray-800";
    if (planName.toLowerCase().includes("pro") || planName.toLowerCase().includes("business")) return "bg-blue-100 text-blue-800";
    if (planName.toLowerCase().includes("enterprise")) return "bg-purple-100 text-purple-800";
    return "bg-green-100 text-green-800";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Upgrade Your Plan</DialogTitle>
          <p className="text-muted-foreground">
            {currentPlan ? `Current plan: ${currentPlan.name}` : "Choose a plan to continue creating events"}
          </p>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading plans...</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4">
            {plans.map((plan) => (
              <Card
                key={plan._id}
                className={`cursor-pointer transition-all hover:shadow-lg ${
                  selectedPlan?._id === plan._id ? "ring-2 ring-primary shadow-lg" : ""
                } ${plan.price === 0 ? "opacity-60" : ""}`}
                onClick={() => plan.price > 0 && setSelectedPlan(plan)}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getPlanIcon(plan.name)}
                      <CardTitle className="text-lg">{plan.name}</CardTitle>
                    </div>
                    <Badge className={getPlanBadgeColor(plan.name)}>
                      {plan.price === 0 ? "Free" : "Paid"}
                    </Badge>
                  </div>
                  <CardDescription>{plan.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <span className="text-3xl font-bold">₹{plan.price}</span>
                    {plan.durationDays > 0 && (
                      <span className="text-muted-foreground text-sm">/{plan.durationDays} days</span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-green-500" />
                      <span>
                        {plan.eventLimit === 0 ? "Unlimited" : plan.eventLimit} Events
                      </span>
                    </div>
                    {plan.userLimit > 0 && (
                      <div className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-green-500" />
                        <span>{plan.userLimit} Staff/Users</span>
                      </div>
                    )}
                    {plan.storageLimitGB > 0 && (
                      <div className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-green-500" />
                        <span>{plan.storageLimitGB}GB Storage</span>
                      </div>
                    )}
                    {plan.features?.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-green-500" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>

                  <Button
                    className="w-full"
                    variant={selectedPlan?._id === plan._id ? "default" : "outline"}
                    disabled={plan.price === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (plan.price > 0) setSelectedPlan(plan);
                    }}
                  >
                    {plan.price === 0 ? "Current" : selectedPlan?._id === plan._id ? "Selected" : "Select"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleUpgrade} disabled={!selectedPlan || upgrading}>
            {upgrading ? "Processing..." : "Upgrade Plan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
