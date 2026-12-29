
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';
import { INotificationChannel } from '../../../application/notifications/ports/notification-channel.interface';

@Injectable()
export class WhatsAppService implements INotificationChannel {
    private client: Twilio;
    private fromNumber: string;
    private readonly logger = new Logger(WhatsAppService.name);

    constructor(private configService: ConfigService) {
        const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
        const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');
        this.fromNumber = this.configService.get<string>('TWILIO_WHATSAPP_FROM') || 'whatsapp:+14155238886';

        if (accountSid && authToken) {
            this.client = new Twilio(accountSid, authToken);
        } else {
            this.logger.warn('Twilio credentials not found. WhatsApp notifications will define mock behavior.');
        }
    }

    async send(to: string, message: string): Promise<boolean> {
        if (!this.client) {
            this.logger.warn(`[MOCK] Sending WhatsApp to ${to}: ${message}`);
            return true;
        }

        try {
            // Ensure 'to' has 'whatsapp:' prefix if not present
            const toFormatted = to.startsWith('whatsapp:') ? to : `whatsapp:${to}`;

            await this.client.messages.create({
                body: message,
                from: this.fromNumber,
                to: toFormatted,
            });

            this.logger.log(`WhatsApp sent to ${to}`);
            return true;
        } catch (error) {
            this.logger.error(`Failed to send WhatsApp to ${to}`, error);
            return false;
        }
    }
}
