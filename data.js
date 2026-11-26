// Catálogo transcripto del archivo "MAYO 2024 - Programa mensual SIV.ods".
// source.row permite devolver las marcas de cumplimiento al ODS original.
const makeTasks = (sheet, rows, labels, prefix) => labels.map((label, i) => ({
  id: `${prefix}-${rows[i]}`,
  label,
  source: { sheet, row: rows[i] }
}));

export const PROGRAMS = [
  {
    id: 'poes', name: 'POES', subtitle: 'Procedimientos operativos estandarizados de saneamiento',
    sectors: [
      { id: 'poes-pre-despostada', name: 'Despostada', phase: 'Preoperacional', tasks: makeTasks('POES_', [7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29], [
        'DEPÓSITO - GUARDA INSTRUMENTAL DE TRABAJO','AUSENCIA DE CONDENSACIÓN','SUPERFICIES DE PALCOS','CINTA DE HUESOS L.N 1','CINTA DE CORTES L.N 1','MESAS DESPOSTE L.N 1','MESAS DE CHARQUEO L.N 1','CINTA DE HUESOS L.N 2','CINTA DE CORTES L.N 2','MESAS DE DESPOSTE L.N 2','MESAS DE CHARQUEO L.N 2','SIERRAS','MESAS DE ENVASADO PRIMARIO','BALANZA DE CORTES','CINTA DE CORTES ENVASADOS','MESA DE RE - INSPECCIÓN VETERINARIA','MAQUINA DE VACÍO','TÚNEL DE TERMOCONTRACCIÓN','TEMPERATURA DE ESTERILIZADORES','FUNCIONAMIENTO DE LAVAMANOS','CONTROL DE CLORO','ROLDANAS','HERRAMIENTAS'
      ], 'poes-pre-despostada') },
      { id: 'poes-pre-playa', name: 'Playa de faena', phase: 'Preoperacional', tasks: makeTasks('POES_', [31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52], [
        'DEPÓSITO - GUARDA INSTRUMENTAL DE TRABAJO','AUSENCIA DE CONDENSACIÓN','CORTADORA DE CUERNOS','CORTADORA DE PATAS','DESOLLADORAS','SELLOS','TIRABUZON - COCODRILOS','SIERRA DE PECHO','GANCHOS NORIA DE CABEZAS','SIERRA DE 1/2 RESES','BANDEJA DE VISCERAS','TUBOS VISCERAS','SUPERFICIES DE PALCOS','PALCO DE TIPIFICACIÓN - ETIQUETAS.','BATEAS','CARROS','CABINA DE ACIDO LACTICO','TEMPERATURA DE ESTERILIZADORES','FUNCIONAMIENTO DE LAVAMANOS','CONTROL DE CLORO','ROLDANAS','HERRAMIENTAS'
      ], 'poes-pre-playa') },
      { id: 'poes-pre-menudencias', name: 'Menudencias - Tripería', phase: 'Preoperacional', tasks: makeTasks('POES_', [54,55,56,57,58,59,60,61,62,63,64,65,66], [
        'DEPÓSITO - GUARDA INSTRUMENTAL DE TRABAJO','CENTRIFUGA','MESAS DE TRABAJO','CANASTOS DE PLASTICOS','BATEAS, TAMBORES','TUBOS MENUDENCIAS','CORRECTA DISPOSICIÓN DE HIELO','MONDONGUERA','DESARRADORA','DESORILLADORA','CONTROL DE CLORO','ROLDANAS','HACHA CORTADORA DE CABEZAS PARA EXTRACCIÓN DE SESOS'
      ], 'poes-pre-menudencias') },
      { id: 'poes-pre-cuarteo', name: 'Cuarteo', phase: 'Preoperacional', tasks: makeTasks('POES_', [68,69,70,71,72,73,74], [
        'DEPÓSITO - GUARDA INSTRUMENTAL DE TRABAJO','CONTROL DE CLORO','CHAPON','SIERRA DE HUESOS','ROLDANAS','FUNCIONAMIENTO DE LAVAMANOS','TEMPERATURA DE ESTERILIZADORES'
      ], 'poes-pre-cuarteo') },
      { id: 'poes-pre-saladero', name: 'Saladero', phase: 'Preoperacional', tasks: makeTasks('POES_', [76,77,78,79,80,81], [
        'HIGIENE PILETONES','ROLDANAS','CABINA LAVADO POR ASPERSIÓN','HERRAMIENTAS','FUNCIONAMIENTO DE LAVAMANOS','TEMPERATURA ESTERILIZACIÓN'
      ], 'poes-pre-saladero') },
      { id: 'poes-op-despostada', name: 'Despostada', phase: 'Operacional', tasks: makeTasks('POES_', [84,85,86,87,88,89,90], [
        'HIGIENE DE PISOS - PAREDES Y TECHOS','HIGIENE DE EQUIPOS Y UTENCILLOS','TEMPERATURA DE ESTERILIZADORES','FUNCIONAMIENTO DE LAVAMOS','TEMPERATURA DE CARNE EN EL INGRESO','TEMPERATURA DE CORTE A DESPACHAR','CONTROL DE CLORO'
      ], 'poes-op-despostada') },
      { id: 'poes-op-playa', name: 'Playa de faena', phase: 'Operacional', tasks: makeTasks('POES_', [92,93,94,95,96,97,98], [
        'SINCRONIZACION CABEZA - RES - VISCERAS','HIGIENE DE EQUIPOS Y UTENCILLOS','HIGIENE DE PISOS - PAREDES Y TECHOS','TEMPERATURA DE ESTERILIZADORES','FUNCIONAMIENTO DE LAVAMOS','HIGIENE DE PISOS - PAREDES Y TECHOS','CONTROL DE CLORO'
      ], 'poes-op-playa') },
      { id: 'poes-op-menudencias', name: 'Menudencias - Tripería', phase: 'Operacional', tasks: makeTasks('POES_', [100,101,102], [
        'TEMPERATURA DE ESTERILIZADORES','FUNCIONAMIENTO DE LAVAMOS','TEMPERATURA DE COCINAS'
      ], 'poes-op-menudencias') },
      { id: 'poes-op-cuarteo', name: 'Cuarteo', phase: 'Operacional', tasks: makeTasks('POES_', [104,105,106], [
        'TEMPERATURA DE INGRESO DE MATERIA PRIMA','TEMPERATURA DE ESTERILIZADORES','FUNCIONAMIENTO DE LAVAMOS'
      ], 'poes-op-cuarteo') },
      { id: 'poes-op-saladero', name: 'Saladero', phase: 'Operacional', tasks: makeTasks('POES_', [108,109,110,111], [
        'TEMPERATUA ESTERILIZADORES','FUNCIONAMIENTO DE LAVAMOS','TEMPERATURA DE SALA ( >10° )','TEMPERATURA DE AGUA DE PILETONES'
      ], 'poes-op-saladero') }
    ]
  },
  {
    id: 'bpm', name: 'BPM', subtitle: 'Buenas prácticas de manufactura',
    sectors: [
      { id: 'bpm-despostada', name: 'Despostada', tasks: makeTasks('BPM_', [7,8,9,10,11,12], [
        'OPERATIVIDAD DRESSING','OPERATIVIDAD DE DESPOSTADA','OPERATIVIDAD DE CHARQUEO','HUESOS, CARTÍLAGOS, TINTAS, GANGLIOS LINFÁTICOS Y OTROS CONTAMINANTES','OPERATIVIDAD EN EL LAVADO DE HERRAMIENTAS','OPERATIVIDAD EN ESTERILIZADO DE HERRAMIENTAS'
      ], 'bpm-despostada') },
      { id: 'bpm-playa', name: 'Playa de faena', tasks: makeTasks('BPM_', [14,15,16,17,18,19,20,21,22], [
        'NOQUEO','RECORTE DE CUERNOS','SACADO DE UBRE','GARREO MANOS Y PATAS','LIGADURA DE CULATA','SEPARACION Y LIGADO DE ESOFAGO','LAVADO DE CABEZA E INSPECCIÓN','EVISCERADO','OPERATIVIDAD EN LAVADO Y ESTERILIZADO DE HERRAMIENTAS'
      ], 'bpm-playa') },
      { id: 'bpm-menudencias', name: 'Menudencias - Tripería', tasks: makeTasks('BPM_', [24], [
        'OPERATIVIDAD EN LAVADO Y ESTERILIZADO DE HERRAMIENTAS'
      ], 'bpm-menudencias') },
      { id: 'bpm-cuarteo', name: 'Cuarteo', tasks: makeTasks('BPM_', [26], [
        'OPERATIVIDAD EN LAVADO Y ESTERILIZADO DE HERRAMIENTAS'
      ], 'bpm-cuarteo') },
      { id: 'bpm-saladero', name: 'Saladero', tasks: makeTasks('BPM_', [28,29,30,31], [
        'TEMPERATUA ESTERILIZADORES','FUNCIONAMIENTO DE LAVAMOS','TEMPERATURA DE SALA ( >10° )','TEMPERATURA DE AGUA DE PILETONES'
      ], 'bpm-saladero') }
    ]
  },
  {
    id: 'appcc', name: 'APPCC', subtitle: 'PCC / Parámetros operativos críticos',
    sectors: [
      { id: 'appcc-pcc', name: 'PCC / Parámetros operativos críticos', tasks: makeTasks('APPCC', [5,6,7,8], [
        'AUSENCIA DE MANCHAS VERDES Y BLANCAS (CIRC. Nº 3834)','TEMPERATURA DE RECORTES EN DESPOSTADA','DETECTOR DE METALES EN DESPOSTADA','ASPERCION DE ACIDO LACTICO'
      ], 'appcc-pcc') }
    ]
  },
  {
    id: 'sps', name: 'SPS', subtitle: 'Supervisión de instalaciones y sectores',
    sectors: [
      { id: 'sps-generales', name: 'Instalaciones generales y áreas comunes', tasks: makeTasks('SPS', [6,7,8,9,10,11,12,13,14,15,16,17,18,19,20], [
        'CANTINA - COMEDOR','VESTUARIOS - BAÑOS','LAVADERO DE ROLDANAS','SALA DE MÁQUINAS','SALA DE CALDERAS','PAÑOL - INSUMOS','DEPÓSITO DE BOLSAS POLIETILENO','DEPÓSITO DE CAJAS','DOCK DE CARGA','TALLER DE MANTENIMIENTO','SECTOR EFLUENTES','DEPÓSITO DE RODENTICIDAS E INSECTICIDAS','PREDIO Y CONTROL DE PLAGAS','ORDENAMIENTO Y LIMPIEZA DE EXTERIORES','ACCESOS Y CALLES INTERNAS'
      ], 'sps-generales') },
      { id: 'sps-corrales', name: 'Corrales', tasks: makeTasks('SPS', [22,23,24,25,26,27,28,29,30,31,32], [
        'PISOS - PAREDES - TECHOS - TRANQUERAS (puertas)','LUMINARIAS','DEPÓSITO DE FARDO (alimento para más de 24 hs. de estadía)','SUMINISTRO DE AGUA Y USO','DESAGÜES','IDENTIFICACIÓN Y MOVIMIENTO DE LAS TROPAS','SEPARACIÓN E IDENTIFICACIÓN DE LOS OBSERVADOS','SALA DE EMERGENCIAS Y SU OPERATIVIDAD','SALA DE NECROPSIAS Y SU OPERATIVIDAD','LAVADERO DE CAMIONES','VESTUARIOS'
      ], 'sps-corrales') },
      { id: 'sps-despostada', name: 'Despostada', tasks: makeTasks('SPS', [34,35,36,37,38,39,40,41,42,43], [
        'PISOS - PAREDES - TECHOS','LUMINARIAS','SOPORTE DE PANTALLAS','EQUIPOS DE FRÍO - TEMPERATURA AMBIENTE','VENTILADORES','SALA AFILADO DE CUCHILLAS','FUNCIONAMIENTO DE LAVAMANOS','DESAGÜES','HERMETICIDAD (Puertas, portones y ventanas)','RIELES'
      ], 'sps-despostada') },
      { id: 'sps-playa', name: 'Playa de faena', tasks: makeTasks('SPS', [45,46,47,48,49,50,51,52,53,54], [
        'PISOS - PAREDES - TECHOS','RIELES','ILUMINARIAS','VENTILADORES','EXTRACTORES DE AIRE','SALA AFILADO DE CUCHILLAS','CONTROL DE COMISOS - DESNATURALIZACIONDE COMISOS','DESAGÜES','HERMETICIDAD (Puertas, portones y ventanas)','ZONA SUCIA - CAJÓN DE NOQUEO Y CAJÓN GIRATORIO KOSHER'
      ], 'sps-playa') },
      { id: 'sps-menudencias', name: 'Menudencias', tasks: makeTasks('SPS', [56,57,58,59,60,61,62,63], [
        'PISOS - PAREDES - TECHOS','FUNCIONAMIENTO DE LAVAMANOS','LUMINARIAS','VENTILADORES','EXTRACTORES DE AIRE','SALA AFILADO DE CUCHILLAS','DESAGÜES','HERMETICIDAD (Puertas, portones y ventanas)'
      ], 'sps-menudencias') },
      { id: 'sps-cuarteo', name: 'Cuarteo', tasks: makeTasks('SPS', [65,66,67,68,69,70,71,72], [
        'PISOS - PAREDES - TECHOS','LUMINARIAS','VENTILADORES','EQUIPOS DE FRÍO - TEMPERATURA AMBIENTE','EXTRACTORES DE AIRE','SALA AFILADO DE CUCHILLAS','DESAGÜES','HERMETICIDAD (Puertas, portones y ventanas)'
      ], 'sps-cuarteo') },
      { id: 'sps-saladero', name: 'Saladero Kosher', tasks: makeTasks('SPS', [74,75,76,77,78,79,80,81,82,83,84], [
        'PISOS - PAREDES - TECHOS-SOPORTES','TEMPERATURA DE ESTERILIZADORES','FUNCIONAMIENTO DE LAVAMANOS','FUNCIONAMIENTO DE LAVADERO DE CUARTOS','EQUIPOS DE FRÍO - TEMPERATURA AMBIENTE','TEMPERATURA DE PILETONES','CALIDAD DE SAL - ALMACENAMIENTO Y USO-TUBO SOPLADO','LUMINARIAS','VENTILADORES','DESAGÜES','HERMETICIDAD (Puertas)'
      ], 'sps-saladero') },
      { id: 'sps-camaras', name: 'Cámaras, antecámaras y depósitos', description: 'Túneles y depósitos de congelados y depósitos de enfriados.', tasks: makeTasks('SPS', [87,88,89,90,91,92,93,94], [
        'RIELES','DESAGÜES','PISOS - PAREDES - TECHOS - PUERTAS','HERMETICIDAD (Puertas)','ILUMINACIÓN','CONDENSACIÓN','EQUIPOS DEFRÍO Y TEMPERATURA DE CÁMARAS','CONDICIONES DEL PRODUCTO ALMACENADO'
      ], 'sps-camaras') }
    ]
  },
  {
    id: 'bienestar', name: 'BIENESTAR ANIMAL', subtitle: 'Inspección del bienestar animal',
    sectors: [
      { id: 'bienestar-hacienda', name: 'Recepción y manejo de hacienda', tasks: makeTasks('BIENESTAR_ANIMAL', [6,7,8,9,10,11], [
        'RECEPCION DE HACIENDA','DESCENSO DE LOS ANIMALES','ESTADIA EN LA PLANTA','MOVIMIENTO DENTRO DE LA PLANTA','ACCESO A FAENA, INMOVILIZACION Y SUJECION','INSENSIBILIZACION Y SACRIFICIO'
      ], 'bienestar-hacienda') }
    ]
  }
];

export const ALL_SECTORS = PROGRAMS.flatMap(program => program.sectors.map(sector => ({
  ...sector, programId: program.id, programName: program.name, programOrder: PROGRAMS.indexOf(program)
})));
