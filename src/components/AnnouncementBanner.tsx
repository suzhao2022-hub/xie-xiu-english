import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Megaphone, X } from "lucide-react";
import { api } from "@/src/lib/api";

interface Announcement {
  id: string;
  title: string;
  content: string;
  active: number;
  created_at: string;
}

export function AnnouncementBanner() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem("dismissed_announcements");
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    api.getActiveAnnouncements()
      .then((data: Announcement[]) => {
        const visible = data.filter((a) => !dismissed.has(a.id));
        setAnnouncements(visible);
      })
      .catch(() => {});
  }, []);

  const handleDismiss = (id: string) => {
    const next = new Set(dismissed);
    next.add(id);
    setDismissed(next);
    localStorage.setItem("dismissed_announcements", JSON.stringify([...next]));
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
  };

  if (announcements.length === 0) return null;

  return (
    <div className="space-y-3">
      <AnimatePresence>
        {announcements.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-primary/5 border border-primary/10 rounded-xl p-4 flex items-start gap-3"
          >
            <div className="p-1.5 bg-primary/10 rounded-lg text-primary shrink-0 mt-0.5">
              <Megaphone className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">{item.title}</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{item.content}</p>
            </div>
            <button
              onClick={() => handleDismiss(item.id)}
              className="text-muted-foreground hover:text-foreground shrink-0 p-1 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
