/**
 * Health Controller
 * 
 * OBS-002: Endpoint público para monitoramento de uptime.
 * Usado por UptimeRobot, Pingdom, etc.
 */

import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
    @Get()
    @ApiOperation({ summary: 'Health check', description: 'Endpoint público para verificação de uptime. Usado por serviços de monitoramento.' })
    @ApiResponse({ status: 200, description: 'Serviço está operacional' })
    check() {
        return {
            status: 'ok',
            timestamp: new Date().toISOString(),
        };
    }
}
