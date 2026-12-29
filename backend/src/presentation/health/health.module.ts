/**
 * Health Module
 * 
 * Módulo para healthcheck de uptime.
 */

import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

@Module({
    controllers: [HealthController],
})
export class HealthModule { }
