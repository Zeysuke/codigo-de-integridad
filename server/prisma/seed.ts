import { PrismaClient, RoleCode } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando carga de roles, permisos y dependencias de la Gobernación del Quindío...');

  const rolesData = [
    { code: RoleCode.ADMINISTRADOR, name: 'Administrador', description: 'Control total del sistema, permisos y auditoría' },
    { code: RoleCode.GESTOR_INTEGRIDAD, name: 'Gestor de Integridad', description: 'Supervisión del Plan de Acción, validación de evidencias e informes' },
    { code: RoleCode.EQUIPO_CODIGO_INTEGRIDAD, name: 'Equipo de Código de Integridad', description: 'Ejecución de actividades de integridad, actas y evidencias' },
    { code: RoleCode.EQUIPO_GESCO, name: 'Equipo de GESCO', description: 'Gestión del conocimiento (Sexta Dimensión MIPG), noticias y repositorio' },
    { code: RoleCode.EQUIPO_TALENTO_HUMANO, name: 'Equipo de Talento Humano', description: 'Gestión DATH, directorio institucional y bienestar/capacitación' },
  ];

  const createdRoles: Record<string, number> = {};

  for (const r of rolesData) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: {},
      create: r,
    });
    createdRoles[r.code] = role.id;
  }

  const modules = ['noticias', 'repositorio', 'documentos', 'plan_accion', 'informes', 'usuarios'];

  for (const [code, roleId] of Object.entries(createdRoles)) {
    for (const mod of modules) {
      const isAdmin = code === RoleCode.ADMINISTRADOR;
      const isGestor = code === RoleCode.GESTOR_INTEGRIDAD;

      await prisma.rolePermission.upsert({
        where: { roleId_module: { roleId, module: mod } },
        update: {},
        create: {
          roleId,
          module: mod,
          canView: true,
          canCreate: isAdmin || isGestor || mod !== 'usuarios',
          canEdit: isAdmin || isGestor || (mod === 'documentos' || mod === 'noticias'),
          canApprove: isAdmin || isGestor,
          canDelete: isAdmin,
          canExportZip: isAdmin || isGestor || code === RoleCode.EQUIPO_GESCO || code === RoleCode.EQUIPO_CODIGO_INTEGRIDAD,
        },
      });
    }
  }

  const dependencias = [
    'Secretaría Administrativa - Dirección Administrativa de Talento Humano',
    'Secretaría Administrativa',
    'Secretaría Privada',
    'Secretaría del Interior',
    'Secretaría de Hacienda',
    'Secretaría de Planeación',
    'Secretaría de Salud',
    'Secretaría de Educación',
    'Secretaría de Aguas e Infraestructura',
    'Secretaría de Agricultura, Desarrollo Rural y Medio Ambiente',
    'Secretaría de Familia',
    'Secretaría de Cultura',
    'Secretaría de Turismo, Industria y Comercio',
    'Secretaría TIC',
    'Secretaría de Representación Judicial y Defensa',
    'Oficina Asesora Jurídica / Control Interno Disciplinario',
    'Oficina de Control Interno de Gestión (OCIG)',
  ];

  for (const dep of dependencias) {
    await prisma.templateCatalog.create({
      data: {
        category: 'DEPENDENCIA',
        label: dep,
        content: dep,
      },
    });
  }

  const passwordHash = await bcrypt.hash('AdminQuindio2026*', 10);
  await prisma.user.upsert({
    where: { email: 'admin.integridad@quindio.gov.co' },
    update: {},
    create: {
      fullName: 'Yerson Camilo Piedrahita Artunduaga',
      documentId: '1004913187',
      email: 'admin.integridad@quindio.gov.co',
      passwordHash,
      position: 'Contratista - Equipo GESCO+I e Integridad',
      dependency: 'Secretaría Administrativa - Dirección Administrativa de Talento Humano',
      roleId: createdRoles[RoleCode.ADMINISTRADOR],
    },
  });

  console.log('Seed completado exitosamente.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
