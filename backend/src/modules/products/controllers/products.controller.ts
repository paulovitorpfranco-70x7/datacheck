
import {
    Controller,
    Post,
    Put,
    Delete,
    UseInterceptors,
    UploadedFile,
    BadRequestException,
    NotFoundException,
    Get,
    Query,
    Body,
    Param,
    UseGuards,
    Inject,
    Logger,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes, ApiBody, ApiQuery, ApiParam } from '@nestjs/swagger';
import { ImportService } from '../services/import.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { JwtAuthGuard } from '../../../infrastructure/auth/guards/jwt-auth.guard';
import { PaginationDto } from '../../../shared/dto/pagination.dto';

@ApiTags('products')
@ApiBearerAuth('JWT-auth')
@Controller('products')
@UseGuards(JwtAuthGuard) // Security Sprint PR-5: Todos os endpoints requerem autenticação
export class ProductsController {
    private readonly logger = new Logger(ProductsController.name);

    constructor(
        @Inject(ImportService)
        private readonly importService: ImportService,
        @InjectRepository(Product)
        private productRepository: Repository<Product>,
    ) { }

    @Post('import')
    @ApiOperation({ summary: 'Importar produtos via Excel', description: 'Importa produtos em massa a partir de arquivo Excel (.xlsx, .xls) ou ODS' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                },
            },
        },
    })
    @ApiResponse({ status: 201, description: 'Produtos importados com sucesso' })
    @ApiResponse({ status: 400, description: 'Arquivo inválido ou erro de validação' })
    @ApiResponse({ status: 401, description: 'Não autorizado' })
    @UseInterceptors(FileInterceptor('file', {
        limits: {
            fileSize: 10 * 1024 * 1024, // 10MB - Security Audit Fix
        },
    }))
    async importProducts(@UploadedFile() file: { buffer: Buffer; originalname: string; mimetype: string; size: number }) {
        this.logger.log('Import requested');

        if (!file) {
            throw new BadRequestException('Nenhum arquivo foi enviado');
        }

        this.logger.log(`File received: ${file.originalname} (${file.mimetype}, ${file.size} bytes)`);

        // Validar tipo de arquivo
        const allowedMimeTypes = [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
            'application/vnd.ms-excel', // .xls
            'application/vnd.oasis.opendocument.spreadsheet', // .ods
        ];

        if (!allowedMimeTypes.includes(file.mimetype)) {
            this.logger.error(`Invalid MIME type: ${file.mimetype}`);
            throw new BadRequestException(`Apenas arquivos Excel (.xlsx, .xls) ou ODS são permitidos. Recebido: ${file.mimetype}`);
        }

        try {
            this.logger.log('Calling importService.importFromExcel...');
            const result = await this.importService.importFromExcel(file);
            this.logger.log('Import completed successfully');

            return {
                success: result.success,
                message: result.success
                    ? `${result.imported} produtos importados com sucesso`
                    : `Importação concluída com ${result.errors.length} erros`,
                imported: result.imported,
                errors: result.errors,
                details: result.details,
            };
        } catch (error) {
            this.logger.error('Import error', error instanceof Error ? error.stack : error);
            throw new BadRequestException(
                error instanceof Error ? error.message : 'Erro ao importar produtos'
            );
        }
    }

    @Post('import-batch')
    @ApiOperation({ summary: 'Importar lote de produtos', description: 'Importa um array de produtos (usado para processamento em lotes/chunks)' })
    @ApiBody({
        schema: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    ean: { type: 'string' },
                    description: { type: 'string' },
                    averageCost: { type: 'number' },
                    stockCurve: { type: 'string' },
                    unitsPerPackage: { type: 'number' },
                },
            },
        },
    })
    @ApiResponse({ status: 201, description: 'Lote processado com sucesso' })
    @ApiResponse({ status: 401, description: 'Não autorizado' })
    async importBatch(@Body() batch: any[]) {
        this.logger.log(`Batch import requested with ${batch?.length} items`);

        if (!Array.isArray(batch) || batch.length === 0) {
            throw new BadRequestException('Lote inválido ou vazio');
        }

        try {
            const result = await this.importService.importBatch(batch);
            return result;
        } catch (error) {
            this.logger.error('Batch import error', error instanceof Error ? error.stack : error);
            throw new BadRequestException(
                error instanceof Error ? error.message : 'Erro ao processar lote'
            );
        }
    }

    @Get()
    @ApiOperation({ summary: 'Listar produtos', description: 'Lista todos os produtos com filtros opcionais por curva ABC e busca textual' })
    @ApiQuery({ name: 'curve', required: false, enum: ['A', 'B', 'C'], description: 'Filtrar por curva ABC' })
    @ApiQuery({ name: 'search', required: false, description: 'Buscar por descrição ou EAN' })
    @ApiResponse({ status: 200, description: 'Lista de produtos retornada com sucesso' })
    @ApiResponse({ status: 401, description: 'Não autorizado' })
    async listProducts(
        @Query() pagination: PaginationDto,
        @Query('curve') curve?: 'A' | 'B' | 'C',
        @Query('search') search?: string,
    ) {
        const { page = 1, limit = 10 } = pagination;
        const skip = (page - 1) * limit;

        const queryBuilder = this.productRepository.createQueryBuilder('product');

        if (curve) {
            queryBuilder.andWhere('product.stockCurve = :curve', { curve });
        }

        if (search) {
            queryBuilder.andWhere(
                '(product.description ILIKE :search OR product.ean LIKE :search)',
                { search: `%${search}%` }
            );
        }

        const [products, total] = await queryBuilder
            .orderBy('product.description', 'ASC')
            .skip(skip)
            .take(limit)
            .getManyAndCount();

        return {
            data: products,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            }
        };
    }

    @Get('stats')
    @ApiOperation({ summary: 'Obter estatísticas de produtos', description: 'Retorna contagem total e distribuição por curva ABC' })
    @ApiResponse({ status: 200, description: 'Estatísticas retornadas com sucesso' })
    @ApiResponse({ status: 401, description: 'Não autorizado' })
    async getStats() {
        const total = await this.productRepository.count();
        const curveA = await this.productRepository.count({ where: { stockCurve: 'A' } });
        const curveB = await this.productRepository.count({ where: { stockCurve: 'B' } });
        const curveC = await this.productRepository.count({ where: { stockCurve: 'C' } });

        return {
            total,
            byCurve: {
                A: curveA,
                B: curveB,
                C: curveC,
            },
        };
    }

    @Get(':ean')
    @ApiOperation({ summary: 'Buscar produto por EAN', description: 'Busca um produto específico pelo código de barras (EAN)' })
    @ApiParam({ name: 'ean', description: 'Código de barras do produto' })
    @ApiResponse({ status: 200, description: 'Produto encontrado ou não encontrado (retorna found: false)' })
    @ApiResponse({ status: 401, description: 'Não autorizado' })
    async findByEan(@Param('ean') ean: string) {
        const product = await this.productRepository.findOne({ where: { ean } });

        if (!product) {
            return {
                found: false,
                message: 'Produto não encontrado',
                ean,
            };
        }

        return {
            found: true,
            product,
        };
    }

    @Post()
    @ApiOperation({ summary: 'Criar novo produto', description: 'Cadastra um novo produto no sistema' })
    @ApiBody({
        schema: {
            type: 'object',
            required: ['ean', 'description'],
            properties: {
                ean: { type: 'string', example: '7891234567890' },
                description: { type: 'string', example: 'Dipirona 500mg' },
                averageCost: { type: 'number', example: 12.50 },
                stockCurve: { type: 'string', enum: ['A', 'B', 'C'], example: 'A' },
                unitsPerPackage: { type: 'number', example: 10 },
            },
        },
    })
    @ApiResponse({ status: 201, description: 'Produto criado com sucesso' })
    @ApiResponse({ status: 400, description: 'Dados inválidos ou produto já existe' })
    @ApiResponse({ status: 401, description: 'Não autorizado' })
    async createProduct(@Body() body: {
        ean: string;
        description: string;
        averageCost?: number;
        stockCurve?: 'A' | 'B' | 'C';
        unitsPerPackage?: number;
    }) {
        // Validar campos obrigatórios (apenas EAN e descrição)
        if (!body.ean || !body.description) {
            throw new BadRequestException('Campos obrigatórios: ean, description');
        }

        // Verificar se já existe
        const existing = await this.productRepository.findOne({ where: { ean: body.ean } });
        if (existing) {
            throw new BadRequestException('Produto com este código de barras já existe');
        }

        // Criar produto
        const product = this.productRepository.create({
            ean: body.ean,
            description: body.description,
            averageCost: body.averageCost ?? 0,
            stockCurve: body.stockCurve ?? 'C',
            unitsPerPackage: body.unitsPerPackage ?? null,
        });

        await this.productRepository.save(product);

        return {
            success: true,
            message: 'Produto cadastrado com sucesso',
            product,
        };
    }

    @Put(':id')
    @ApiOperation({ summary: 'Atualizar produto', description: 'Atualiza os dados de um produto existente' })
    @ApiParam({ name: 'id', description: 'ID do produto' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                description: { type: 'string' },
                averageCost: { type: 'number' },
                stockCurve: { type: 'string', enum: ['A', 'B', 'C'] },
                unitsPerPackage: { type: 'number' },
                ean: { type: 'string' },
            },
        },
    })
    @ApiResponse({ status: 200, description: 'Produto atualizado com sucesso' })
    @ApiResponse({ status: 400, description: 'Dados inválidos' })
    @ApiResponse({ status: 404, description: 'Produto não encontrado' })
    @ApiResponse({ status: 401, description: 'Não autorizado' })
    async updateProduct(
        @Param('id') id: string,
        @Body() body: {
            description?: string;
            averageCost?: number;
            stockCurve?: 'A' | 'B' | 'C';
            unitsPerPackage?: number;
            ean?: string;
        }
    ) {
        const product = await this.productRepository.findOne({ where: { id } });
        if (!product) {
            throw new NotFoundException('Produto não encontrado');
        }

        // Validar EAN único se for alterado
        if (body.ean && body.ean !== product.ean) {
            const existing = await this.productRepository.findOne({ where: { ean: body.ean } });
            if (existing) {
                throw new BadRequestException('Já existe outro produto com este EAN');
            }
            product.ean = body.ean;
        }

        if (body.description !== undefined) product.description = body.description;
        if (body.averageCost !== undefined) product.averageCost = body.averageCost;
        if (body.stockCurve !== undefined) product.stockCurve = body.stockCurve;
        if (body.unitsPerPackage !== undefined) product.unitsPerPackage = body.unitsPerPackage;

        await this.productRepository.save(product);

        return {
            success: true,
            message: 'Produto atualizado com sucesso',
            product,
        };
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Deletar produto', description: 'Remove um produto (soft delete)' })
    @ApiParam({ name: 'id', description: 'ID do produto' })
    @ApiResponse({ status: 200, description: 'Produto removido com sucesso' })
    @ApiResponse({ status: 404, description: 'Produto não encontrado' })
    @ApiResponse({ status: 401, description: 'Não autorizado' })
    async deleteProduct(@Param('id') id: string) {
        const product = await this.productRepository.findOne({ where: { id } });
        if (!product) {
            throw new NotFoundException('Produto não encontrado');
        }

        // Soft Delete (graças ao @DeleteDateColumn na entidade)
        await this.productRepository.softDelete(id);

        return {
            success: true,
            message: 'Produto removido com sucesso',
        };
    }
}
