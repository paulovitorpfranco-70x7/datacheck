
export interface INotificationChannel {
    send(to: string, message: string): Promise<boolean>;
}
