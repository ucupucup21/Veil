import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { usePrivy } from "@privy-io/react-auth";
import { Settings as SettingsIcon, Shield, Bell, Eye, LogOut } from "lucide-react";

export default function Settings() {
  const { logout } = usePrivy();

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4 space-y-4">
        {/* Header */}
        <div className="flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-primary" />
          <h1 className="text-xl sm:text-2xl font-bold">Settings</h1>
        </div>

        {/* Privacy Settings */}
        <Card className="glass">
          <CardContent className="p-4 space-y-4">
            <h3 className="text-sm font-medium flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              Privacy
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm">Hide profile metrics</p>
                  <p className="text-xs text-muted-foreground">Keep followers/following private</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm">Ghost mode</p>
                  <p className="text-xs text-muted-foreground">Hide your activity from others</p>
                </div>
                <Switch />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card className="glass">
          <CardContent className="p-4 space-y-4">
            <h3 className="text-sm font-medium flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              Notifications
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm">Push notifications</p>
                  <p className="text-xs text-muted-foreground">Receive alerts for activity</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm">Email notifications</p>
                  <p className="text-xs text-muted-foreground">Weekly digest of activity</p>
                </div>
                <Switch />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Display Settings */}
        <Card className="glass">
          <CardContent className="p-4 space-y-4">
            <h3 className="text-sm font-medium flex items-center gap-2">
              <Eye className="w-4 h-4 text-primary" />
              Display
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm">Dark mode</p>
                  <p className="text-xs text-muted-foreground">Use dark theme</p>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Logout */}
        <Button
          variant="destructive"
          className="w-full"
          onClick={() => logout()}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Disconnect Wallet
        </Button>
      </div>
    </MainLayout>
  );
}
