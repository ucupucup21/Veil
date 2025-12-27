import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Lock, TrendingUp, Users, Clock, Filter } from "lucide-react";
import { useState } from "react";

export default function Explore() {
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  const filters = [
    { id: "accessible", label: "Only accessible to me", icon: Lock },
    { id: "timelock", label: "Time-lock ending soon", icon: Clock },
    { id: "mutual", label: "Mutual-gated", icon: Users },
  ];

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl sm:text-2xl font-bold">Explore</h1>
          <Button variant="outline" size="sm" className="gap-2">
            <Filter className="w-4 h-4" />
            <span className="hidden sm:inline">Filters</span>
          </Button>
        </div>

        {/* Filters */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {filters.map((filter) => (
            <Button
              key={filter.id}
              variant={activeFilter === filter.id ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveFilter(activeFilter === filter.id ? null : filter.id)}
              className="flex-shrink-0 gap-1.5"
            >
              <filter.icon className="w-3.5 h-3.5" />
              <span className="text-xs">{filter.label}</span>
            </Button>
          ))}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="trending-public" className="w-full">
          <TabsList className="w-full glass">
            <TabsTrigger value="trending-public" className="flex-1 gap-1.5">
              <TrendingUp className="w-4 h-4" />
              <span className="hidden xs:inline">Public</span>
            </TabsTrigger>
            <TabsTrigger value="trending-encrypted" className="flex-1 gap-1.5">
              <Lock className="w-4 h-4" />
              <span className="hidden xs:inline">Encrypted</span>
            </TabsTrigger>
            <TabsTrigger value="circles" className="flex-1 gap-1.5">
              <Users className="w-4 h-4" />
              <span className="hidden xs:inline">Circles</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="trending-public" className="mt-4 space-y-4">
            <Card className="glass">
              <CardContent className="p-6 text-center text-muted-foreground">
                <TrendingUp className="w-8 h-8 mx-auto mb-2 text-primary/50" />
                <p className="text-sm">No trending public posts</p>
                <p className="text-xs mt-1">Posts will appear here as they gain engagement</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trending-encrypted" className="mt-4 space-y-4">
            <Card className="glass border-primary/20">
              <CardContent className="p-6 text-center">
                <Lock className="w-8 h-8 mx-auto mb-2 text-primary" />
                <p className="text-sm text-muted-foreground">Encrypted posts are blurred</p>
                <p className="text-xs mt-1 text-muted-foreground">
                  Try unlock to reveal content protected by VEIL
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="circles" className="mt-4 space-y-4">
            <Card className="glass">
              <CardContent className="p-6 text-center text-muted-foreground">
                <Users className="w-8 h-8 mx-auto mb-2 text-primary/50" />
                <p className="text-sm">Discover Circles</p>
                <p className="text-xs mt-1">Join private communities with encrypted governance</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
