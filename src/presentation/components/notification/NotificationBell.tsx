import { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, Check } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '@/infrastructure/http/api';
import { cn } from '@/lib/utils';

interface Notification {
    id: string;
    title: string;
    message: string;
    type: 'expired' | 'warning' | 'info';
    isRead: boolean;
    createdAt: string;
}

export function NotificationBell() {
    const { token, isAuthenticated } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const fetchNotifications = useCallback(async () => {
        if (!token) return;
        try {
            const response = await api.request<Notification[]>({ method: 'GET', url: '/notifications' });
            setNotifications(response.data);
        } catch (e) {
            console.error('Failed to fetch notifications', e);
        }
    }, [token]);

    useEffect(() => {
        if (isAuthenticated) {
            fetchNotifications();
            const interval = setInterval(fetchNotifications, 60000); // 1 min poll
            return () => clearInterval(interval);
        }
    }, [isAuthenticated, fetchNotifications]);

    useEffect(() => {
        // Close on click outside
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const markAsRead = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!token) return;
        try {
            // Optimistic update
            setNotifications(prev => prev.filter(n => n.id !== id));
            await api.request({ method: 'PATCH', url: `/notifications/${id}/read` });
        } catch (e) {
            fetchNotifications(); // Revert on error
        }
    };

    const markAllRead = async () => {
        if (!token) return;
        setNotifications([]);
        await api.request({ method: 'POST', url: '/notifications/mark-all-read' });
    };

    const unreadCount = notifications.length;

    // Não renderiza se não estiver autenticado
    if (!isAuthenticated) {
        return null;
    }

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-2 rounded-full hover:bg-muted transition-colors mr-2"
                aria-label="Notificações"
            >
                <Bell className="w-6 h-6 text-foreground" />
                {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-3 h-3 bg-destructive rounded-full border-2 border-background animate-pulse" />
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-card border border-border rounded-xl shadow-lg z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                    <div className="p-4 border-b border-border flex justify-between items-center bg-muted/30">
                        <h3 className="font-semibold text-sm">Notificações</h3>
                        {unreadCount > 0 && (
                            <button onClick={markAllRead} className="text-xs text-primary hover:underline font-medium">
                                Marcar todas como lidas
                            </button>
                        )}
                    </div>

                    <div className="max-h-[400px] overflow-y-auto">
                        {notifications.length === 0 ? (
                            <div className="p-8 text-center text-muted-foreground text-sm flex flex-col items-center gap-2">
                                <Bell className="w-8 h-8 opacity-20" />
                                <p>Nenhuma notificação nova</p>
                            </div>
                        ) : (
                            notifications.map(notif => (
                                <div key={notif.id} className="p-4 border-b border-border hover:bg-muted/50 transition-colors flex gap-3 group relative">
                                    <div className={cn(
                                        "w-2 h-2 mt-2 rounded-full flex-shrink-0 shadow-sm",
                                        notif.type === 'expired' ? "bg-destructive shadow-destructive/50" : "bg-amber-500 shadow-amber-500/50"
                                    )} />
                                    <div className="flex-1 space-y-1">
                                        <p className="text-sm font-medium leading-none text-foreground">{notif.title}</p>
                                        <p className="text-xs text-muted-foreground leading-relaxed">{notif.message}</p>
                                        <p className="text-[10px] text-muted-foreground mt-1 opacity-70">
                                            {new Date(notif.createdAt).toLocaleString()}
                                        </p>
                                    </div>
                                    <button
                                        onClick={(e) => markAsRead(notif.id, e)}
                                        className="absolute right-2 top-2 p-1.5 rounded-full text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-background hover:text-primary transition-all shadow-sm border border-transparent hover:border-border"
                                        title="Marcar como lida"
                                    >
                                        <Check className="w-3 h-3" />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
