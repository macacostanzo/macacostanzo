/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║         MONITOR DE INVERSIONES IOL — v3.54                   ║
 * ║         Google Apps Script                                    ║
 * ╠══════════════════════════════════════════════════════════════╣
 * ║  CAMBIOS v3.54: fix — la fila que agrega _actualizarEvolucion() ║
 * ║  en cada "Actualizar Todo" no tenía el mismo formato "USD #.###" ║
 * ║  que las filas del historial, y quedaba como número pelado      ║
 * ║  (ej. "49764,90239" en vez de "USD 49.765"). También se         ║
 * ║  redondean valorTotal/aporte/retiro antes de guardarlos.        ║
 * ╠══════════════════════════════════════════════════════════════╣
 * ║  CAMBIOS v3.53 (hoja Evolucion — valor de la cartera en el      ║
 * ║  tiempo, para graficarlo en el Monitor Consolidado):            ║
 * ║  - Nueva hoja "Evolucion": cada "Actualizar Todo" deja (o pisa, ║
 * ║    si ya corriste hoy) una fila con la fecha de hoy, el valor    ║
 * ║    total de la cartera, y los aportes/extracciones del día       ║
 * ║    (tomados de Flujos_TIR, que ya junta IOL + Ingresos_Egresos). ║
 * ║  - Nuevo ítem de menú "📈 Cargar Evolución Histórica (IOL,       ║
 * ║    último año)": carga una sola vez ~1 año de historial real     ║
 * ║    que guarda la API de IOL (no existía en esta planilla antes   ║
 * ║    de hoy) — de ahí en más sigue solo con lo de arriba.          ║
 * ║  CAMBIOS v3.52 (fix: Derechos de Mercado sumados como USD):     ║
 * ║  - Reportado por Maki: TLCTO mostraba TIR de -14% en Renta_Fija ║
 * ║    (y el Precio Promedio salía inflado a USD 119,2 en vez de    ║
 * ║    los USD 103,2 reales de IOL). Causa: la compra de TLCTD del   ║
 * ║    23/1/2026 vino partida en el export de Movimientos en dos    ║
 * ║    filas — la principal (comisión USD 5,16 incluida) y una      ║
 * ║    aparte solo con "Otros Imp." (Derechos de Mercado, $74,82).  ║
 * ║    Confirmado con el comprobante real de IOL: esos $74,82 son   ║
 * ║    PESOS, pero la fila venía etiquetada "Inversión Argentina    ║
 * ║    Dólares" y se sumaban crudos como si fueran USD 74,82 (en    ║
 * ║    vez de ~USD 0,05 al convertir por el MEP del día) — inflando ║
 * ║    el costo ~14% en esa compra. Afectaba a 13 de 19 ONs de Maki ║
 * ║    (todas las que tuvieron una fila de Derechos de Mercado      ║
 * ║    separada en una compra en USD). Ahora: una fila secundaria   ║
 * ║    sin Comisión ni IVA propios (solo "Otros Imp.") se trata     ║
 * ║    siempre como pesos y se convierte por MEP antes de sumarla,  ║
 * ║    si la operación principal es en USD.                         ║
 * ║  CAMBIOS v3.51 (falta BA.CD en Equivalencias):                  ║
 * ║  - Reportado por Maki: compró BAC (Bank of America) en          ║
 * ║    diciembre, parte como BA.C y parte como BA.CD — pero BA.CD    ║
 * ║    no estaba en Equivalencias, quedó agregada una fila vacía al  ║
 * ║    operarse por primera vez. Sin moneda cargada, esa compra      ║
 * ║    caía al fallback de Tipo Cuenta (dice "Pesos") y el monto en  ║
 * ║    USD real se dividía por el MEP de más, subestimando el costo. ║
 * ║    Confirmado en IOL (BCBA, t0): BA.CD cotiza en USD. Agregada   ║
 * ║    al seed — pero la fila vacía YA existente en cada planilla no ║
 * ║    se pisa sola, hay que completarla a mano (ver README).        ║
 * ║  CAMBIOS v3.50 (benchmark SPY seguía fallando tras v3.49):      ║
 * ║  - "Sin datos (falta cotización histórica)" seguía apareciendo  ║
 * ║    con solo ~15 pedidos a GOOGLEFINANCE, en fechas hábiles de    ║
 * ║    semana sin nada raro — una falla transitoria de Google, no    ║
 * ║    de volumen. Ahora, si falla la fecha exacta, se reintenta con ║
 * ║    el día siguiente y el día anterior antes de rendirse.         ║
 * ║  CAMBIOS v3.49 (fix: benchmark SPY daba números sin sentido):  ║
 * ║  - Reportado un -63,54% de "TIR si hubiera sido S&P 500" —      ║
 * ║    v3.48 pedía una cotización histórica a GOOGLEFINANCE por     ║
 * ║    cada Compra/Venta de CADA ticker de Renta Variable (no solo  ║
 * ║    los candidatos que Radar termina mostrando) — con una cuenta ║
 * ║    de varios años, demasiados pedidos a la vez, y algunos        ║
 * ║    fallaban en silencio, agujereando el XIRR simulado. Ahora el ║
 * ║    benchmark por ticker (Detalle_Compras) solo se calcula para   ║
 * ║    los tickers que Radar va a mostrar de verdad — mismo criterio ║
 * ║    de los dos lados (constante BENCHMARK_RV).                    ║
 * ║  - Además, tanto el benchmark de Portfolio como el de cada       ║
 * ║    ticker ahora chequean si falta alguna cotización histórica    ║
 * ║    antes de calcular el XIRR — si falta, muestran "Sin datos     ║
 * ║    (falta cotización histórica)" en vez de un número corrupto.   ║
 * ║  CAMBIOS v3.48 (costo de oportunidad vs. S&P 500 por ticker):  ║
 * ║  - Nueva sección en Radar: "Costo de Oportunidad vs. S&P 500"   ║
 * ║    — para Renta Variable con más de 6 meses y G/P No Realizado  ║
 * ║    peor que -15%, compara tu TIR real contra la TIR que         ║
 * ║    hubieras tenido comprando/vendiendo S&P 500 en las MISMAS    ║
 * ║    fechas y montos de tus compras/ventas reales (no solo la     ║
 * ║    primera compra — pedido explícito por tener compras          ║
 * ║    distribuidas en el tiempo en todos los activos).              ║
 * ║  - Detalle_Compras gana una fila "Ref. S&P 500" al final de     ║
 * ║    cada ticker de Renta Variable, y columnas ocultas (M-Q) que   ║
 * ║    simulan la compra/venta de SPY lote por lote — mismo          ║
 * ║    mecanismo que el benchmark de Portfolio (v3.46), aplicado     ║
 * ║    por ticker en vez de a toda la cartera.                       ║
 * ║  CAMBIOS v3.47 (regresión de v3.44 encontrada al auditar):      ║
 * ║  - _candidatosRV() (sugiere tickers en "Acción Sugerida" de     ║
 * ║    Desbalanceo, Radar sección 1) seguía leyendo la columna S    ║
 * ║    de Posiciones (Prima/Desc vs. teórico) que v3.44 dejó vacía  ║
 * ║    al sacar esa comparación — devolvía [] en silencio desde      ║
 * ║    entonces, así que "Comprar ≈ USD X" aparecía sin ningún       ║
 * ║    ticker sugerido. Ahora usa el mismo criterio que ya usa       ║
 * ║    Sugerencia de Inversión (distancia a tu costo promedio).      ║
 * ║  CAMBIOS v3.46 (benchmark S&P 500 money-weighted de verdad):   ║
 * ║  - v3.45 comparaba contra un CAGR simple desde el primer        ║
 * ║    depósito — inútil si depositás mes a mes (feedback directo). ║
 * ║    Ahora Flujos_TIR tiene columnas ocultas (H/I/K) que simulan   ║
 * ║    comprar/vender S&P 500 con cada depósito/extracción real, en  ║
 * ║    su fecha real, y Portfolio le calcula el XIRR a esa plata     ║
 * ║    simulada con el mismo método que a tu TIR real — mismo        ║
 * ║    criterio, misma ponderación por fecha, comparable de verdad.  ║
 * ║  CAMBIOS v3.44 (sacado Precio Teórico/Prima vs. NYSE):          ║
 * ║  - Un CEDEAR se arbitra todo el tiempo contra su subyacente,    ║
 * ║    así que la Prima/Desc % contra el precio teórico (cols Q/R/S ║
 * ║    de Posiciones, con GOOGLEFINANCE) era en la práctica ruido    ║
 * ║    de centavos, no una señal útil para decidir dónde comprar —  ║
 * ║    a pedido explícito, se sacó. "Conviene Operar" (col T) ahora ║
 * ║    compara siempre ARS vs USD directo del mismo ticker, para     ║
 * ║    todos los CEDEARs (antes solo los sin ratio+NYSE usaban esa   ║
 * ║    comparación más simple).                                      ║
 * ║  - Sugerencia de Inversión: Renta Variable ya no rankea por       ║
 * ║    Prima/Desc vs. teórico — ahora rankea por qué tan por debajo  ║
 * ║    de tu propio costo promedio está cada ticker (promediar a la  ║
 * ║    baja), sin depender de ningún dato externo.                   ║
 * ║  CAMBIOS v3.43 (CRCEO, BOPREAL, IRCFO — a pedido explícito):   ║
 * ║  - Ingresos por Renta/Dividendos ignoraba cualquier monto       ║
 * ║    negativo (retenciones/correcciones) en vez de restarlo —    ║
 * ║    afecta a CASI TODA LA CUENTA, no solo CRCEO (confirmado:     ║
 * ║    435 filas negativas, ~USD 20 en total que no se restaban).  ║
 * ║    Ahora se suma el monto con su signo real, sea + o -.        ║
 * ║  - Canje BOPREAL (07/03/2024, BPO27 → BPOA7/B7/C7/D7, 110      ║
 * ║    nominales, $0 en las 5 filas): se leía como una pérdida      ║
 * ║    total del costo de BPO27 + costo $0 en las series nuevas —   ║
 * ║    ahora el costo se transfiere proporcional a los nominales    ║
 * ║    que recibió cada serie nueva, sin realizar nada.             ║
 * ║  - IRCFO: investigado, no se tocó — su -50% de G/P No Real. es  ║
 * ║    un corrimiento cosmético entre Ingresos y G/P No Realizado   ║
 * ║    (el Retorno Total y el TIR ya están bien, por eso el reporte ║
 * ║    de Opus no lo marcó como error de cálculo). Arreglarlo bien  ║
 * ║    necesitaría el cronograma real de amortización del bono      ║
 * ║    (qué % de nominal se devolvió en cada pago), un dato que no   ║
 * ║    está en la cuenta ni en la API — no se adivina, ver README.  ║
 * ║  CAMBIOS v3.42 (hallazgos "menores" de la revisión con Opus):  ║
 * ║  - 3 filas de más/mal etiquetadas en Equivalencias: PAMPAD y   ║
 * ║    QQDD eran duplicados de PAMPD/QQQD con el mismo ticker base ║
 * ║    — por el "último gana" al armar el mapa ticker USD, podían  ║
 * ║    tapar al ticker real y dejar Precio USD vacío para esa      ║
 * ║    posición. RUCDO estaba sembrado con Moneda_Op=USD cuando es ║
 * ║    el par ARS de RUCDD (afecta la regla general de moneda de   ║
 * ║    v3.40 para Compra/Venta de RUCDO). ⚠️ Revisar Equivalencias: ║
 * ║    si ya tenés filas MSFDT/PAMPAD/QQDD (poblarEquivalencias()  ║
 * ║    nunca las borra solo), borralas a mano.                     ║
 * ║  - Token IOL y saldo cacheado pasan de ScriptProperties a      ║
 * ║    UserProperties — antes cualquiera con acceso de edición a   ║
 * ║    la hoja podía leer el token desde el editor de Apps Script;  ║
 * ║    ahora queda aislado a tu cuenta. Vas a tener que volver a    ║
 * ║    iniciar sesión IOL una vez después de este cambio.          ║
 * ║  - La nota de "última corrida" en la página web (doGet) se      ║
 * ║    mete en el HTML sin escapar — bajo riesgo (la escribe el     ║
 * ║    propio script, acceso ya es "Solo yo"), pero ahora se        ║
 * ║    escapa por las dudas.                                        ║
 * ║  CAMBIOS v3.41 (3 fixes de Radar + lock entre corridas):       ║
 * ║  - Arbitraje ARS/USD usaba la col S de Posiciones (prima del   ║
 * ║    CEDEAR vs teórico NYSE) en vez de calcular la prima ARS/USD ║
 * ║    del mismo ticker — por eso siempre salían las mismas ~27    ║
 * ║    CEDEARs con el mismo numerito (un gap estructural, no un    ║
 * ║    arbitraje real). Ahora se calcula directo de precioARS/MEP  ║
 * ║    vs precioUSD, igual que la col T (Conviene Operar).         ║
 * ║  - Alertas Renta Fija pedía la TIR a la cotización de IOL, que ║
 * ║    no trae ese campo para ONs/Bonos — sección siempre vacía.   ║
 * ║    Ahora reutiliza la TIR por posición que ya calcula          ║
 * ║    Posiciones (col M), igual que ya hace Sugerencia de         ║
 * ║    Inversión.                                                   ║
 * ║  - Sugerencia de Inversión: si no tenías ninguna posición de   ║
 * ║    Renta Mixta/FCI, el gap completo de esa clase se comía la   ║
 * ║    mayor parte del presupuesto sin tener candidatos — quedaba  ║
 * ║    "sin asignar" en vez de repartirse entre RV/RF. Ahora el    ║
 * ║    presupuesto solo compite entre clases con candidatos reales.║
 * ║  - LockService en _actualizarTodoCore(): si el botón del celu  ║
 * ║    y el trigger diario corrían a la vez, podían duplicar filas ║
 * ║    o pisarse en Historial. Ahora la segunda corrida espera o   ║
 * ║    corta con un mensaje claro en vez de competir por las hojas.║
 * ║  CAMBIOS v3.40 (regla general de moneda, reemplaza excepciones ║
 * ║  puntuales de GD29/PBA25/BDC24):                                ║
 * ║  - IMPORTANTE: revisar manualmente la fila GD29 en Equivalencias║
 * ║    y cambiar Moneda_Op de "USD" a "ARS" (como sus hermanos      ║
 * ║    GD30/GD35/GD38/GD41) — sin este cambio en la planilla, las   ║
 * ║    Compras/Ventas de GD29 se leerían mal con la regla nueva.    ║
 * ║  - procesarMovimientos(): en vez de una lista fija de tickers   ║
 * ║    "excepción", ahora toda fila de ingreso (Renta/Dividendos/   ║
 * ║    Amortización) usa la moneda del sufijo " US$" crudo de la    ║
 * ║    fila, y toda fila de operación (Compra/Venta/FCI/Transfer.)  ║
 * ║    usa la Moneda_Op del ticker en Equivalencias — "Tipo Cuenta" ║
 * ║    deja de usarse salvo como respaldo para movimientos sin      ║
 * ║    ticker (Depósito/Extracción/Débito/Crédito/Otro).            ║
 * ║  - importarMovimientosIOL(): mismo criterio al sintetizar el    ║
 * ║    sufijo "US$" para Pago de Renta/Dividendos/Amortización —    ║
 * ║    ahora usa solo el sufijo real de la API, no Equivalencias.   ║
 * ║  - Validado contra los 2.256 movimientos con ticker de la       ║
 * ║    planilla real de Maki: 0 diferencias contra el comportamiento║
 * ║    anterior (una vez corregido GD29 en Equivalencias). No        ║
 * ║    verificado todavía contra las planillas de Frank/Trini/Jose. ║
 * ║  CAMBIOS v3.39 (fix TIR/Ganancia Total sobrestimadas):         ║
 * ║  - "Crédito" ya no se cuenta como retiro real. Confirmado con  ║
 * ║    un caso concreto (comprobante de IOL): un Crédito de         ║
 * ║    USD 448,88 tenía un Débito de exactamente el mismo monto al  ║
 * ║    día siguiente — un movimiento interno que se revierte solo, ║
 * ║    no plata que haya salido de la cuenta. El Débito ya se        ║
 * ║    ignoraba (cae en "OTRO", el patrón de DEBITO solo reconoce   ║
 * ║    "Débito - Producto"), pero el Crédito sí sumaba como retiro  ║
 * ║    — metiendo un retiro fantasma. Ahora se ignora, igual que     ║
 * ║    Débito/Otro (mismo tratamiento que cualquier interés que      ║
 * ║    queda como efectivo en la cuenta, igual que Renta/Dividendos).║
 * ║  - Ingresos_Egresos convertía TODO depósito/extracción en pesos ║
 * ║    con el MEP de HOY, sin importar la fecha real — a pesar de    ║
 * ║    que Portfolio dice "usando MEP histórico". Ahora usa el MEP   ║
 * ║    de la fecha real de cada fila (mismo helper _getCCL que ya    ║
 * ║    usa procesarMovimientos()).                                    ║
 * ║  CAMBIOS v3.38 (de una revisión independiente, ver README):   ║
 * ║  - Fix grave: con el token IOL vencido, el error se tragaba      ║
 * ║    por separado en cada función que pega contra la API y el     ║
 * ║    script seguía de largo calculando con precios en $0 —         ║
 * ║    Posiciones/Portfolio quedaban PISADOS con valuaciones en      ║
 * ║    cero (Radar llegaba a sugerir comprar miles de dólares de     ║
 * ║    más). _actualizarTodoCore() ahora confirma el token ANTES de ║
 * ║    tocar nada — si no hay sesión, no se actualiza nada y se      ║
 * ║    conserva el último dato bueno.                                ║
 * ║  - Fix: la excepción de GD29 (ARS mal etiquetado) aplastaba      ║
 * ║    también sus pagos de renta/amortización genuinamente en       ║
 * ║    dólares (marcados "US$"), dejando ~USD 22,5 de ingresos       ║
 * ║    reales en centavos. Ahora respeta el sufijo "US$" de la fila  ║
 * ║    cruda.                                                          ║
 * ║  - Fix: el saldo de IOL solo se guardaba si daba >0 — un saldo   ║
 * ║    real en $0 (gastaste todo en una moneda) nunca se actualizaba ║
 * ║    y quedaba el último valor viejo para siempre.                 ║
 * ║  CAMBIOS v3.37:                                               ║
 * ║  - Fix de fondo en Equivalencias: TLCPD estaba con Moneda_Op=  ║
 * ║    ARS (igual que su par TLCPO), rompiendo el patrón D=USD de  ║
 * ║    siempre (TLCMD/TLCMO, TLCTD/TLCTO sí lo tenían bien). Por    ║
 * ║    eso una Compra(TLCPD) nueva se importaba como "Inversion     ║
 * ║    Argentina Pesos" en vez de Dolares, y su precio (ya en USD)  ║
 * ║    terminaba dividido por el MEP de más — Monto Invertido de    ║
 * ║    una compra de 500 nominales (~USD 500 reales) salía muy      ║
 * ║    por debajo de eso. Corregido a USD.                          ║
 * ║  - Se revisó TODA la tabla de Equivalencias buscando el mismo   ║
 * ║    patrón (ticker D emparejado con su base, ambos con la misma  ║
 * ║    moneda) — el único caso real era TLCPD. El otro candidato    ║
 * ║    que apareció (BBD) no es un par de monedas, es un ticker      ║
 * ║    totalmente distinto (Banco Bradesco) que por casualidad       ║
 * ║    termina en D como BB (BlackBerry) — se descartó.              ║
 * ║  CAMBIOS v3.36:                                               ║
 * ║  - Ratio de TSM confirmado por Maki (9 CEDEARs = 1 acción) —   ║
 * ║    agregado a poblarRatios(), ya que get_asset_info de IOL no  ║
 * ║    lo expone. Con esto "Precio Teórico"/arbitraje en Radar ya  ║
 * ║    funciona para TSM también, no solo Equivalencias.            ║
 * ║  CAMBIOS v3.35:                                               ║
 * ║  - Agregado TSM/TSMD (Taiwan Semiconductor) a Equivalencias —  ║
 * ║    ticker nuevo detectado como "sin clasificar". Confirmado    ║
 * ║    contra la API de IOL: TSM=ARS, TSMD=USD, mismo par de        ║
 * ║    siempre (get_asset_info → related_symbols). NO se agregó     ║
 * ║    ratio en Ratios_CEDEAR todavía — no hay forma de verificar   ║
 * ║    el ratio real sin adivinar, así que queda pendiente (solo    ║
 * ║    afecta "Precio Teórico"/arbitraje en Radar, no Posiciones    ║
 * ║    ni TIR).                                                       ║
 * ║  CAMBIOS v3.34:                                               ║
 * ║  - La página del botón (login + Actualizar Todo) ahora tiene   ║
 * ║    abajo un link "📄 Abrir planilla completa" a la Google       ║
 * ║    Sheet de esta misma cuenta — así, después de loguearse y     ║
 * ║    actualizar desde el celu, se pasa a ver los datos frescos    ║
 * ║    sin salir a buscar la planilla a mano.                       ║
 * ║  CAMBIOS v3.33:                                               ║
 * ║  - Fix: tocando "Actualizar Todo" desde el celu (recién          ║
 * ║    logueada, sesión IOL activa) daba "❌ Error: undefined" sin   ║
 * ║    ninguna pista. Causa: generarRadar() corría SIN try/catch     ║
 * ║    dentro de _actualizarTodoCore() (a diferencia de cada otro    ║
 * ║    paso) — si tiraba algo, el error se escapaba crudo hasta el   ║
 * ║    cliente, y un error sin agarrar no siempre llega con          ║
 * ║    .message al navegador ("undefined"). Ahora queda contenido    ║
 * ║    como el resto de los pasos, con el mensaje real visible.      ║
 * ║  - Los manejadores de error de la página web (v3.30/v3.32) ya   ║
 * ║    no muestran "undefined" pelado si err.message no viene —      ║
 * ║    caen a un mensaje genérico legible.                            ║
 * ║  CAMBIOS v3.32:                                               ║
 * ║  - Se puede iniciar sesión de IOL desde el celular: la página   ║
 * ║    web del botón "Actualizar Todo" (v3.30) ahora tiene arriba   ║
 * ║    un formulario de usuario/contraseña + estado de la sesión   ║
 * ║    ("🔓 activa (~X min)" / "🔒 vencida"). Antes el único login  ║
 * ║    posible era el popup de SpreadsheetApp.getUi(), que no       ║
 * ║    existe fuera del menú de Sheets (no en el Web App). Mismo    ║
 * ║    criterio de siempre: la contraseña NUNCA se guarda, se usa   ║
 * ║    una sola vez para pedir el token y se descarta.               ║
 * ║  - _getTokenIOL() se separó en _solicitarTokenIOL(usuario,      ║
 * ║    password) para que la reuse tanto el popup del menú como el ║
 * ║    login web nuevo (misma lógica, sin duplicar código).         ║
 * ║  CAMBIOS v3.31:                                               ║
 * ║  - Fix: usando el botón del celu (v3.30), el token IOL vencido ║
 * ║    (dura 30 min) hacía crashear _getTokenIOL() con un error     ║
 * ║    interno de Google poco claro — y peor, importarMovimientosIOL║
 * ║    atrapaba ese crash y devolvía "0 movimientos nuevos" como si ║
 * ║    hubiera funcionado, ocultando que en realidad no se trajo    ║
 * ║    nada de IOL. Ahora _getTokenIOL() tira un error claro cuando ║
 * ║    no hay sesión interactiva para renovar el token, e           ║
 * ║    importarMovimientosIOL() ya no lo esconde como éxito.        ║
 * ║  - Esto NO resuelve el problema de fondo: sin una sesión         ║
 * ║    interactiva abierta, el trigger diario y el botón del celu   ║
 * ║    solo pueden traer datos nuevos de IOL si el token sigue       ║
 * ║    vigente de una sesión manual reciente (dura 30 min). Fuera   ║
 * ║    de eso, "Actualizar Todo" corre igual y recalcula con lo que ║
 * ║    ya hay en la planilla, pero no trae movimientos/saldo/       ║
 * ║    precios nuevos — y ahora al menos lo va a decir, no a         ║
 * ║    esconderlo.                                                   ║
 * ║  CAMBIOS v3.30:                                               ║
 * ║  - Botón "Actualizar Todo" usable desde el celular: el menú     ║
 * ║    "📊 Inversiones" no existe en la app de Sheets para celular  ║
 * ║    (solo en la versión de escritorio del navegador), así que   ║
 * ║    correr una actualización a demanda desde el celu era        ║
 * ║    imposible sin "modo escritorio". Nuevo doGet()/              ║
 * ║    webActualizar(): implementando este script como "Aplicación ║
 * ║    web" (Ejecutar como: Yo / Acceso: Solo yo) da una URL con    ║
 * ║    un botón — guardada como acceso directo en la pantalla de   ║
 * ║    inicio, se abre y se comporta como una app. Reusa            ║
 * ║    actualizarTodoSilencioso() (v3.25), ya sin UI.               ║
 * ║  CAMBIOS v3.29:                                               ║
 * ║  - Fix en Portfolio → "Flujos de Capital": "Total Depositado"  ║
 * ║    y "Total Retirado" sumaban solo Flujos_TIR!B2:B999,          ║
 * ║    mientras que TIR Anualizada y TIR por clase usaban B2:B2000 ║
 * ║    (D/E/F2:2000) — inconsistente, y las dos primeras dejaban   ║
 * ║    plata afuera en cuentas activas con más de 999 movimientos  ║
 * ║    relevantes en Flujos_TIR, en silencio (sin error). Reportado║
 * ║    en la cuenta de Jose.                                        ║
 * ║  - En vez de subir el número mágico, el rango ahora se calcula ║
 * ║    del largo REAL de Flujos_TIR en cada corrida (+200 de        ║
 * ║    margen) — no vuelve a pasar sin importar cuánto crezca la   ║
 * ║    cuenta. Para que el rango sea el de HOY, _escribirFlujosTIR ║
 * ║    ahora corre ANTES que _escribirPortfolio (antes era al       ║
 * ║    revés).                                                       ║
 * ║  CAMBIOS v3.28:                                               ║
 * ║  - Fix en Detalle_Compras: el ajuste por split dividía el      ║
 * ║    Precio de cada fila (para hacerlo comparable a hoy) pero    ║
 * ║    dejaba la Cantidad SIN ajustar — Cantidad × Precio dejaba   ║
 * ║    de cerrar contra Monto, y Valor Actual/G-P quedaban         ║
 * ║    subestimados por el mismo factor del split (multiplicaban   ║
 * ║    la cantidad vieja, de antes del split, por el precio de     ║
 * ║    hoy, ya post-split). Reportado con BKNG: Cantidad=10,       ║
 * ║    Precio=0,27, pero Monto=69,33 no cerraba ni cerca. Ahora     ║
 * ║    Cantidad también se multiplica por el factor de split, así  ║
 * ║    Cantidad × Precio vuelve a reconciliar contra Monto.         ║
 * ║  CAMBIOS v3.27:                                               ║
 * ║  - "🔍 Diagnóstico: TIR Renta Fija" ahora agrupa POR TICKER    ║
 * ║    (abiertos y cerrados) con TODOS sus flujos — no solo los    ║
 * ║    15 más grandes del conjunto. Antes un ticker cerrado con    ║
 * ║    pérdida de capital pero con cupones cobrados en el medio no ║
 * ║    mostraba esos cobros si eran chicos frente a la compra/     ║
 * ║    venta. Ordenado por peor TIR primero, para ver de entrada   ║
 * ║    qué está arrastrando el agregado.                            ║
 * ║  CAMBIOS v3.26:                                               ║
 * ║  - Nuevo menú "🔍 Diagnóstico: TIR Renta Fija (agregado vs.    ║
 * ║    por ticker)": para cuando el TIR agregado de Portfolio no   ║
 * ║    cierra contra el rango de TIRs individuales en Posiciones   ║
 * ║    (reportado en la cuenta de Trini: agregado 1,17% vs.        ║
 * ║    individuales 5,07%-15,11%). Recalcula el agregado en el     ║
 * ║    momento y muestra los 15 flujos más grandes de Renta Fija — ║
 * ║    sin este dato no se puede distinguir un bug real (moneda    ║
 * ║    mal etiquetada) de un efecto normal (compra grande reciente ║
 * ║    que todavía no maduró y arrastra el promedio ponderado).    ║
 * ║  CAMBIOS v3.25:                                               ║
 * ║  - Actualización automática por trigger de tiempo (para no      ║
 * ║    depender de abrir la planilla desde la compu). Nuevo menú:  ║
 * ║    "⏰ Programar Actualización Diaria" (pide hora/minuto,       ║
 * ║    instala un trigger que corre de lunes a viernes) y "⏰       ║
 * ║    Quitar Actualización Diaria".                                ║
 * ║  - Fix necesario para que esto funcione: actualizarTodo()       ║
 * ║    llamaba a SpreadsheetApp.getUi() como primera línea — un     ║
 * ║    trigger headless no tiene UI, así que el run entero fallaba  ║
 * ║    antes de hacer nada. Se separó el trabajo real (sin UI) en   ║
 * ║    _actualizarTodoCore(); actualizarTodo() (menú) le agrega los ║
 * ║    alerts, actualizarTodoSilencioso() (trigger) deja constancia ║
 * ║    de cada corrida como nota en Radar!A1 en vez de un alert.    ║
 * ║  CAMBIOS v3.24:                                               ║
 * ║  - Detalle_Compras ahora también lista las VENTAS (parciales)  ║
 * ║    de tickers que siguen en cartera, con su propia Variación % ║
 * ║    vs. precio actual. Antes solo se veía la señal de Reentrada ║
 * ║    si Radar la cruzaba (caída ≥10%) — ahora se puede auditar   ║
 * ║    a mano cualquier operación de cualquier ticker en cartera,  ║
 * ║    esté cerca del umbral o no. Nueva columna "Tipo" (Compra/   ║
 * ║    Venta). Sigue acotado a posiciones abiertas hoy — un ticker ║
 * ║    vendido del todo no aparece acá (ver Historial para esos).  ║
 * ║  CAMBIOS v3.23:                                               ║
 * ║  - Fix TIR Renta Fija (87%→103%, seguía mal tras v3.21):       ║
 * ║    escaneo sistemático de TODOS los "Pago de Renta" de RF vs.  ║
 * ║    % de la tenencia nominal. PBA25 (confirmado por Maki contra ║
 * ║    IOL) y BDC24 (misma firma exacta) tienen sus compras/ventas ║
 * ║    correctamente en USD, pero sus "Pago de Renta" vienen en    ║
 * ║    PESOS aunque Tipo Cuenta diga "Dolares" — leídos como USD   ║
 * ║    directo daban pagos de 9%-32% de la tenencia en un solo     ║
 * ║    cupón (imposible); convertidos por MEP dan ~0,03%-0,06%     ║
 * ║    consistente entre sí. Con ambos fix, TIR RF estimado baja   ║
 * ║    a ~8%.                                                       ║
 * ║  - Nuevo menú "🔍 Diagnóstico: Pagos de Renta/Amortización      ║
 * ║    Implausibles": escanea TODA Renta Fija (no ticker por        ║
 * ║    ticker) y flagea cualquier pago que supere el 5% de la      ║
 * ║    tenencia nominal — para encontrar este tipo de bug antes    ║
 * ║    de que se note en el TIR final, no después.                 ║
 * ║  CAMBIOS v3.22:                                               ║
 * ║  - Fix Costo Prom. de MELI (y cualquier ticker con el mismo    ║
 * ║    patrón): v3.20 sumaba TODAS las filas de un mismo Nro. de   ║
 * ║    Mov., pero con datos reales apareció un segundo patrón      ║
 * ║    (MELID): pares de filas con la MISMA cantidad/precio pero   ║
 * ║    Montos de magnitud COMPARABLE (no una comisión chica) —     ║
 * ║    sumarlas duplicaba el costo. Costo Prom. de MELI saltó de   ║
 * ║    USD 14,76 a USD 24,77 vs. los USD 16,16 reales de IOL. La   ║
 * ║    distribución real (3 planillas) es limpiamente bimodal:     ║
 * ║    comisiones caen en 0-20% del monto principal, "duplicados"  ║
 * ║    caen en 70-100%+, hueco vacío entre medio. Ahora solo se    ║
 * ║    suma lo que cae bajo 30% del monto principal.                ║
 * ║  CAMBIOS v3.21:                                               ║
 * ║  - Fix del TIR de Renta Fija ~87%: GD29 en esta cuenta no      ║
 * ║    tiene par "GD29D" — TODAS sus filas en Movimientos vienen   ║
 * ║    etiquetadas "Inversion Argentina Dolares" pero Precio/Monto ║
 * ║    están en PESOS. Confirmado reconstruyendo el % de la par    ║
 * ║    implícito con el MEP histórico de cada fecha: curva         ║
 * ║    42%→39%→32%→24%→27%→35%→74% (2021→2025), calcada al Bonar   ║
 * ║    2029 real. Tomado como USD directo, la venta del 30/5/2025  ║
 * ║    (146 títulos) quedaba contabilizada como US$129.191 en vez  ║
 * ║    de los ~US$107 reales — un solo flujo mal escalado que      ║
 * ║    inflaba todo el XIRR de Renta Fija. procesarMovimientos()   ║
 * ║    ahora excluye a GD29 de la detección de moneda por Tipo     ║
 * ║    Cuenta y la convierte por MEP como cualquier ticker en ARS. ║
 * ║  CAMBIOS v3.20:                                               ║
 * ║  - Fix importante y de fondo: el diagnóstico de v3.19          ║
 * ║    encontró 252 casos (no 1) de operaciones partidas por IOL   ║
 * ║    en más de una fila bajo el mismo Nro. de Mov. — importe     ║
 * ║    principal en una fila, comisión/impuesto en otra, misma     ║
 * ║    moneda. No eran duplicados por error: procesarMovimientos() ║
 * ║    elegía UNA fila y descartaba la otra, perdiendo a veces la  ║
 * ║    parte más grande del monto real. Ahora SUMA todas las filas ║
 * ║    de la moneda predominante del grupo, en vez de descartar.   ║
 * ║  - El diagnóstico "Operaciones Partidas en Varias Filas"       ║
 * ║    (antes "Movimientos Duplicados") pasa a ser informativo:    ║
 * ║    ya no sugiere borrar filas, solo lista para espiar casos    ║
 * ║    puntuales con una diferencia inusualmente grande.           ║
 * ║  CAMBIOS v3.19:                                               ║
 * ║  - Encontrada la causa real de TLCMO/TLCTO: dos filas en       ║
 * ║    Movimientos con el mismo Nro. de Mov. + Boleto (misma       ║
 * ║    compra pegada dos veces) con Montos distintos — una         ║
 * ║    incompleta, otra correcta. procesarMovimientos() se queda   ║
 * ║    con "la primera que diga Dólares" sin chequear cuál es      ║
 * ║    correcta, así que la fila mala podía ganar en silencio.     ║
 * ║  - Nuevo menú "🔍 Diagnóstico: Movimientos Duplicados":         ║
 * ║    encuentra TODOS los Nro. de Mov. con más de una fila y      ║
 * ║    Montos que no coinciden, en toda la hoja Movimientos.       ║
 * ║  CAMBIOS v3.18:                                               ║
 * ║  - Nuevo menú "🔍 Diagnóstico: Ticker Puntual": pide un ticker  ║
 * ║    y vuelca de una sola vez sus filas de Equivalencias (más    ║
 * ║    cualquier otro ticker que comparta su Ticker_Base), todos   ║
 * ║    sus movimientos con cómo se interpreta cada uno, el         ║
 * ║    cantActual/costoActual resultante y el precio que trae la   ║
 * ║    API — para diagnosticar un caso puntual (ej. TLCMO/TLCTO)   ║
 * ║    de una sola corrida en vez de ir pidiendo datos sueltos.    ║
 * ║  CAMBIOS v3.17:                                               ║
 * ║  - El fix de escala de v3.16 no alcanzaba a todas las ONs: el  ║
 * ║    chequeo esRF exigía que "Tipo" en Equivalencias fuera        ║
 * ║    EXACTAMENTE 'ON' o 'Bono' (sensible a mayúsc./espacios).    ║
 * ║    Nueva _esRF() normaliza antes de comparar, usada en los 4   ║
 * ║    lugares del script que distinguen Renta Fija.               ║
 * ║  - Nuevo menú "🔍 Diagnóstico: Clasificación Renta Fija":       ║
 * ║    encuentra tickers cuya Clase/Tipo "suena a" Renta Fija/ON/  ║
 * ║    Bono en Equivalencias pero no matchea exacto — esos quedan  ║
 * ║    afuera de TODO lo específico de Renta Fija sin que se note  ║
 * ║    a simple vista (precio ×100, exclusión de Reentrada,        ║
 * ║    Alertas RF, TIR agregada de Portfolio).                     ║
 * ║  CAMBIOS v3.16:                                               ║
 * ║  - Fix: "Precio Prom USD" en Renta Fija quedaba en escala      ║
 * ║    "dólares por unidad nominal" (ej. 0,955) mientras "Precio   ║
 * ║    USD" (cotización en vivo) está en % del nominal (ej.        ║
 * ║    95,5) — 100 veces distintas, no comparables a simple        ║
 * ║    vista. Ahora Precio Prom también se expresa en % del        ║
 * ║    nominal para Bonos/ONs.                                     ║
 * ║  CAMBIOS v3.15:                                               ║
 * ║  - Nueva sección en el Radar: "💡 Sugerencia de Inversión —    ║
 * ║    ¿Dónde poner el efectivo disponible?". Reparte el efectivo  ║
 * ║    real disponible (Portfolio) entre posiciones YA EXISTENTES  ║
 * ║    (no propone tickers nuevos a propósito), priorizando el     ║
 * ║    hueco más grande vs el target de asignación, y dentro de    ║
 * ║    Renta Variable ordenando por Prima/Desc % vs el precio      ║
 * ║    teórico (valor real vs precio actual) y en Renta Fija por   ║
 * ║    TIR actual — sin superar el techo de concentración por      ║
 * ║    ticker de Config.                                           ║
 * ║  CAMBIOS v3.14:                                               ║
 * ║  - Fix: AL29D tenía su propio Ticker_Base en vez de apuntar a  ║
 * ║    AL29 (a diferencia de AL30/AL30D, que sí están bien         ║
 * ║    vinculados) — comprar en pesos y vender en dólares (o al    ║
 * ║    revés) dejaba una posición fantasma que nunca se cerraba,   ║
 * ║    aunque en la realidad ya estaba vendida.                    ║
 * ║  - Nuevo menú "🔧 Reparar Ticker_Base": revisa TODOS los pares  ║
 * ║    ARS/USD de Equivalencias (no solo AL29D) y corrige          ║
 * ║    cualquiera con el mismo problema en la planilla real.       ║
 * ║  CAMBIOS v3.13:                                               ║
 * ║  - Nuevo menú "🔍 Diagnóstico: Valor Total vs IOL": compara el  ║
 * ║    "Valor Actual" que calcula el sheet (suma cantidad×precio   ║
 * ║    de cada posición) contra el total oficial que informa la    ║
 * ║    propia API de IOL (titulosValorizados en                    ║
 * ║    /api/v2/estadocuenta) — para acotar rápido si hay un error  ║
 * ║    de valuación en algún lado (precio, split, clasificación)   ║
 * ║    sin tener que revisar posición por posición.                ║
 * ║  CAMBIOS v3.12:                                               ║
 * ║  - Saldo Manual (ARS/USD) en Config: para cuentas de IOL donde ║
 * ║    /api/v2/estadocuenta rechaza el token incluso recién         ║
 * ║    obtenido (probablemente falta activar el producto "Estado   ║
 * ║    de Cuenta" en Mi Cuenta → APIs de invertironline.com), se   ║
 * ║    puede cargar el saldo a mano como respaldo — Portfolio lo   ║
 * ║    usa solo si la API no trajo nada.                           ║
 * ║  - _inicializarConfig() ahora agrega los parámetros que falten ║
 * ║    a una hoja Config YA EXISTENTE en vez de no hacer nada —    ║
 * ║    antes, si la hoja ya tenía contenido de una versión previa, ║
 * ║    los parámetros nuevos nunca le aparecían.                   ║
 * ║  CAMBIOS v3.11:                                               ║
 * ║  - Fix importante: importarMovimientosIOL() detectaba "es USD" ║
 * ║    solo por el sufijo " US$" (Pago de Renta/Dividendos). Una   ║
 * ║    Compra/Venta de un CEDEAR cuyo propio ticker ya es la       ║
 * ║    versión USD (GOGLD, IBITD, METAD, ...) quedaba etiquetada   ║
 * ║    "Inversion Argentina Pesos" por error, y el precio (ya en   ║
 * ║    USD) se terminaba dividiendo por el MEP de nuevo → precios  ║
 * ║    absurdamente bajos y variaciones % exageradas. Ahora cruza  ║
 * ║    contra Equivalencias (moneda) además del sufijo.            ║
 * ║  - Nuevo menú "🔧 Reparar Tipo Cuenta": corrige en la hoja      ║
 * ║    Movimientos las filas ya importadas con este problema, sin  ║
 * ║    tocar el precio/monto (que ya estaba bien) — solo la        ║
 * ║    etiqueta de moneda.                                         ║
 * ║  CAMBIOS v3.10:                                               ║
 * ║  - Fix: si _actualizarSaldoIOL() fallaba (o daba $0 en ambas   ║
 * ║    monedas), actualizarTodo() lo tragaba en silencio — solo   ║
 * ║    quedaba en el log de ejecuciones. Ahora se avisa en el      ║
 * ║    resumen final ("⚠️ Saldo: no se pudo actualizar / revisar   ║
 * ║    si no es real").                                            ║
 * ║  - Fix: comparación de moneda ("dólar" vs "dolar") ahora       ║
 * ║    ignora tildes — una cuenta en USD con el acento en la       ║
 * ║    respuesta de la API podía no sumarse nunca al saldo.        ║
 * ║  - Nuevo menú "🔍 Diagnóstico: Saldo IOL": muestra cada cuenta  ║
 * ║    de /api/v2/estadocuenta con su moneda cruda, cómo se        ║
 * ║    interpretó (ARS/USD) y el disponible, para separar "no hay  ║
 * ║    nada en efectivo" (real) de "algo no matchea" (bug).        ║
 * ║  CAMBIOS v3.9:                                               ║
 * ║  - poblarEquivalencias()/poblarRatios() unifican lo que ya    ║
 * ║    estaba cargado a mano en las planillas de Maki, Frank y    ║
 * ║    Trini: 273 tickers en Equivalencias (antes 184) y 104 en   ║
 * ║    Ratios_CEDEAR (antes 89). Menos tickers van a caer en      ║
 * ║    "⚠️ COMPLETAR" al usar el mismo script en cualquiera de     ║
 * ║    las tres planillas (o una nueva).                          ║
 * ║  CAMBIOS v3.8:                                               ║
 * ║  - Nueva hoja "Detalle_Compras": una fila por cada compra      ║
 * ║    individual (no por ticker) de las posiciones abiertas, con ║
 * ║    precio pagado vs precio actual y variación % — para ver    ║
 * ║    cómo viene promediando cada lote, no solo el promedio      ║
 * ║    agregado que ya muestra Posiciones. Ajusta por split       ║
 * ║    (misma lógica que Reentrada); en Renta Fija muestra precio ║
 * ║    de compra vs actual pero sin variación % (amortiza capital,║
 * ║    no es comparable como en Renta Variable).                  ║
 * ║  CAMBIOS v3.7:                                               ║
 * ║  - _calcularSplitsPorTicker() también detecta splits que      ║
 * ║    llegan como "Transferencia de Titulos IN" sin valor en     ║
 * ║    efectivo sobre una posición existente (no solo "Pago de    ║
 * ║    Dividendos"). Confirmado con BKNG: su ajuste de ratio de   ║
 * ║    CEDEAR entró como TRANSF_IN, no como dividendo, y por eso  ║
 * ║    v3.4-v3.6 no lo ajustaban — quedaba atrapado solo por el   ║
 * ║    filtro genérico de "caída >40%, verificar".                ║
 * ║  CAMBIOS v3.6:                                               ║
 * ║  - /api/operaciones NO trae depósitos/extracciones (son       ║
 * ║    movimientos de cuenta, no operaciones de mercado) — por    ║
 * ║    eso hoy se cargan a mano en Ingresos_Egresos. Nuevo menú   ║
 * ║    "Diagnóstico: Movimientos de Cuenta" que prueba endpoints  ║
 * ║    candidatos para ubicar ese dato y poder automatizarlo.     ║
 * ║  CAMBIOS v3.5:                                               ║
 * ║  - Reentrada ahora es SOLO Renta Variable. En Renta Fija/ONs  ║
 * ║    el precio baja por amortización de capital según           ║
 * ║    cronograma — no es "está barato", es descuento normal del  ║
 * ║    nominal remanente. Para bonos ya existe la sección de       ║
 * ║    Alertas Renta Fija (basada en TIR, que sí aplica ahí).     ║
 * ║  CAMBIOS v3.4:                                               ║
 * ║  - Ajuste de splits en Reentrada: cuando un split llega como  ║
 * ║    acreditación de títulos sin efectivo (cantidad>0, monto=0, ║
 * ║    la misma señal que ya usaba calcularPosiciones() para la   ║
 * ║    cantidad), ahora también se usa para dividir el precio de  ║
 * ║    la última Compra/Venta por el ratio del split antes de     ║
 * ║    compararlo con el precio actual. Antes solo se ajustaba la ║
 * ║    cantidad y quedaba una caída falsa en Reentrada.           ║
 * ║  CAMBIOS v3.3:                                               ║
 * ║  - Detección de splits/canjes de CEDEAR NO capturados por     ║
 * ║    Movimientos (red de seguridad para cuando la acreditación  ║
 * ║    de títulos no llegó como movimiento importable): se        ║
 * ║    compara la cantidad calculada contra la cantidad real que  ║
 * ║    informa HOY la API de IOL (Posiciones, cols "Cantidad IOL  ║
 * ║    (hoy)" / "⚠️ Revisar Split/Canje"). El Radar excluye de     ║
 * ║    "Reentrada" los tickers marcados así y los avisa aparte.   ║
 * ║  CAMBIOS v3.2:                                               ║
 * ║  - Nueva hoja "Config": targets de asignación (RV/RF/Mixta)  ║
 * ║    y umbrales de riesgo/rebalanceo/TIR ahora se leen de la   ║
 * ║    planilla, no están fijos en el código. El MISMO           ║
 * ║    monitor_iol.js sirve para Maki, Frank, Trini, etc. — cada ║
 * ║    quien ajusta su propio perfil editando su hoja Config.    ║
 * ║  CAMBIOS v3.1 (foco: inversora largo placista):               ║
 * ║  - Fix: "Reentrada" del Radar comparaba un objeto contra      ║
 * ║    strings y leía una columna inexistente → nunca disparaba.  ║
 * ║    Ahora reutiliza procesarMovimientos() + precios IOL.       ║
 * ║  - Tickers nuevos sin clasificar: en vez de solo un alert que ║
 * ║    se pierde (y que rompe corridas sin UI), se agregan como   ║
 * ║    fila pendiente (⚠️ COMPLETAR) en Equivalencias.             ║
 * ║  - Nueva sección "Concentración de Riesgo" en el Radar:       ║
 * ║    top posiciones, concentración por emisor ON y por tipo     ║
 * ║    de activo, y exposición "sin clasificar".                  ║
 * ║  - Rebalanceo accionable: la sección de Desbalanceo ahora     ║
 * ║    calcula el monto en USD a comprar/vender por clase y       ║
 * ║    sugiere tickers candidatos (los más baratos/caros vs       ║
 * ║    teórico) para Renta Variable.                              ║
 * ║  - Eficiencia: cotizaciones de la API IOL se piden en batch   ║
 * ║    (UrlFetchApp.fetchAll) en vez de una request por ticker.   ║
 * ║  CAMBIOS v3.0:                                               ║
 * ║  - Integración API IOL (movimientos, precios, saldo)         ║
 * ║  - Precios USD directos via API (sin IMPORTXML)              ║
 * ║  - MEP en lugar de CCL                                       ║
 * ║  - Token temporal (contraseña nunca se guarda)               ║
 * ║  - Hoja Ingresos_Egresos para depósitos manuales            ║
 * ║  - Columna "Conviene Operar" en Posiciones                   ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

// ─────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────
const HOJAS = {
  MOVIMIENTOS:      'Movimientos',
  INGRESOS_EGRESOS: 'Ingresos_Egresos',
  CCL:              'CCL',
  EQUIVALENCIAS:    'Equivalencias',
  RATIOS:           'Ratios_CEDEAR',
  POSICIONES:       'Posiciones',
  PORTFOLIO:        'Portfolio',
  RENTA_FIJA:       'Renta_Fija',
  HISTORIAL:        'Historial',
  FLUJOS_TIR:       'Flujos_TIR',
  CONFIG:           'Config',
  DETALLE_COMPRAS:  'Detalle_Compras',
  EVOLUCION:        'Evolucion',
};

const IOL_BASE = 'https://api.invertironline.com';

// Umbrales compartidos por _escribirDetalleCompras() (qué tickers reciben
// la simulación de benchmark contra SPY, cada una pide varias cotizaciones
// históricas a GOOGLEFINANCE) y generarRadar() (qué tickers se muestran en
// "Costo de Oportunidad vs. S&P 500") — tienen que ser el MISMO criterio en
// los dos lados, si no Radar busca un benchmark que nunca se calculó.
const BENCHMARK_RV = {
  UMBRAL_PERDIDA_SOSTENIDA: -0.15, // G/P No Realizado peor que esto
  MESES_MINIMOS_SOSTENIDA:  6,     // y con más de esta antigüedad
};

// Umbrales de riesgo/rebalanceo — valores por DEFECTO, pensados para una
// inversora largo placista. Cada planilla (Maki, Frank, Trini, ...) usa el
// MISMO monitor_iol.js pero puede tener un perfil de riesgo distinto: estos
// valores son solo el fallback cuando la hoja "Config" no existe o no trae
// un valor cargado. Para ajustar el perfil de una persona puntual, se edita
// la hoja Config de SU planilla — no hace falta tocar el código.
const RIESGO = {
  TICKER_REVISAR:   0.15,  // % del portfolio en un solo ticker → revisar
  TICKER_ALERTA:    0.25,  // % del portfolio en un solo ticker → alerta fuerte
  EMISOR_ALERTA:    0.20,  // % del portfolio en ONs/Bonos de un mismo emisor
  REBALANCEO_MIN:   0.03,  // diferencia mínima vs target para sugerir acción
};

// ─────────────────────────────────────────────
// CONFIG POR PLANILLA — targets y umbrales editables sin tocar código
// ─────────────────────────────────────────────
function _cargarConfig() {
  const defaults = {
    targetRV:      0.65,
    targetRF:      0.20,
    targetRM:      0.10,
    tickerRevisar: RIESGO.TICKER_REVISAR,
    tickerAlerta:  RIESGO.TICKER_ALERTA,
    emisorAlerta:  RIESGO.EMISOR_ALERTA,
    rebalanceoMin: RIESGO.REBALANCEO_MIN,
    tirRFObjetivo: 0.08,
    // Fallback manual — para cuando el endpoint de saldo de la API no
    // funciona para esta cuenta (pasa en algunas cuentas de IOL si el
    // producto "Estado de Cuenta" no está activado por separado del de
    // Operaciones). Si la API sí funciona, no hace falta tocar esto.
    saldoManualARS: 0,
    saldoManualUSD: 0,
  };

  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(HOJAS.CONFIG);
  if (!sheet) return defaults;

  const etiquetaAClave = {
    'Target Renta Variable':    'targetRV',
    'Target Renta Fija':        'targetRF',
    'Target Renta Mixta':       'targetRM',
    'Umbral Ticker Revisar':    'tickerRevisar',
    'Umbral Ticker Alerta':     'tickerAlerta',
    'Umbral Emisor Alerta':     'emisorAlerta',
    'Umbral Rebalanceo Min':    'rebalanceoMin',
    'Objetivo TIR Renta Fija':  'tirRFObjetivo',
    'Saldo Manual ARS':         'saldoManualARS',
    'Saldo Manual USD':         'saldoManualUSD',
  };

  const config = Object.assign({}, defaults);
  sheet.getDataRange().getValues().slice(1).forEach(fila => {
    const clave = etiquetaAClave[String(fila[0] || '').trim()];
    if (!clave) return;
    const val = parseFloat(fila[1]);
    if (!isNaN(val) && val >= 0) config[clave] = val;
  });
  return config;
}

// Catálogo completo de parámetros de Config — [etiqueta, default, nota, formato].
// Única fuente de verdad: se usa tanto para crear la hoja de cero como
// para agregarle a una ya existente los parámetros que le falten (nunca
// pisa lo que ya está cargado/editado a mano).
const _CONFIG_PARAMS = [
  ['Target Renta Variable',   0.65, 'Target + Target RF + Target Mixta debería sumar 100%', '0.0%'],
  ['Target Renta Fija',       0.20, '', '0.0%'],
  ['Target Renta Mixta',      0.10, '', '0.0%'],
  ['Umbral Ticker Revisar',   0.15, '% del portfolio en un solo ticker → revisar', '0.0%'],
  ['Umbral Ticker Alerta',    0.25, '% del portfolio en un solo ticker → alerta fuerte', '0.0%'],
  ['Umbral Emisor Alerta',    0.20, '% en ONs/Bonos de un mismo emisor', '0.0%'],
  ['Umbral Rebalanceo Min',   0.03, 'Diferencia mínima vs target para sugerir comprar/vender', '0.0%'],
  ['Objetivo TIR Renta Fija', 0.08, 'TIR anualizada mínima esperada en USD', '0.0%'],
  ['Saldo Manual ARS',        0,    'Opcional — se usa solo si el endpoint de saldo de la API falla para esta cuenta', '#,##0.00'],
  ['Saldo Manual USD',        0,    'Opcional — mismo caso, en dólares', '#,##0.00'],
];

function _inicializarConfig() {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  let   sheet = ss.getSheetByName(HOJAS.CONFIG);
  const esNueva = !sheet;
  if (esNueva) sheet = ss.insertSheet(HOJAS.CONFIG);

  if (esNueva) {
    sheet.getRange(1, 1, 1, 3)
      .setValues([['Parámetro', 'Valor', 'Nota']])
      .setBackground('#1a73e8').setFontColor('white')
      .setFontWeight('bold').setHorizontalAlignment('center');

    sheet.getRange(2, 1, _CONFIG_PARAMS.length, 3)
      .setValues(_CONFIG_PARAMS.map(p => p.slice(0, 3)));
    _CONFIG_PARAMS.forEach((p, i) => sheet.getRange(i + 2, 2).setNumberFormat(p[3]));

    sheet.setColumnWidth(1, 200);
    sheet.setColumnWidth(3, 380);
    sheet.autoResizeColumns(2, 1);
    return;
  }

  // La hoja ya existía (de una versión anterior del script, o editada a
  // mano) — solo se agregan los parámetros que todavía no estén, igual
  // que poblarEquivalencias()/poblarRatios() con sus propias listas.
  const existentes = new Set(
    sheet.getDataRange().getValues().slice(1)
      .map(f => String(f[0] || '').trim()).filter(Boolean)
  );
  const faltantes = _CONFIG_PARAMS.filter(p => !existentes.has(p[0]));
  if (faltantes.length === 0) return;

  const startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, faltantes.length, 3)
    .setValues(faltantes.map(p => p.slice(0, 3)));
  faltantes.forEach((p, i) => sheet.getRange(startRow + i, 2).setNumberFormat(p[3]));
}

// ─────────────────────────────────────────────
// MENÚ
// ─────────────────────────────────────────────
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('📊 Inversiones')
    .addItem('🔄 Actualizar Todo',           'actualizarTodo')
    .addItem('⏰ Programar Actualización Diaria (días hábiles)', 'instalarTriggerDiario')
    .addItem('⏰ Quitar Actualización Diaria', 'desinstalarTriggerDiario')
    .addSeparator()
    .addItem('📥 Pegar Movimientos IOL',     'procesarMovimientos')
    .addSeparator()
    .addItem('🔐 Configurar Acceso IOL',     'configurarAccesoIOL')
    .addItem('⚙️ Inicializar Hojas',         'inicializarHojas')
    .addItem('🎛️ Ver/Editar Config (targets y riesgo)', 'abrirConfig')
    .addItem('⚙️ Diagnostico',         'diagnosticarPosiciones')
    .addItem('🔧 Reparar Tipo Cuenta (precios USD mal etiquetados)', 'repararTipoCuentaMovimientos')
    .addItem('🔧 Reparar Ticker_Base (posiciones fantasma ARS/USD)', 'repararTickerBaseEquivalencias')
    .addItem('🔍 Diagnóstico: Saldo IOL', 'diagnosticarSaldoIOL')
    .addItem('🔍 Diagnóstico: Valor Total vs IOL', 'diagnosticarValorTotal')
    .addItem('🔍 Diagnóstico: Movimientos de Cuenta (depósitos/extracciones)', 'diagnosticarMovimientosCuenta')
    .addItem('🔍 Tickers Pendientes',  'verTickersPendientes')
    .addItem('🔍 Diagnóstico: Clasificación Renta Fija', 'diagnosticarClasificacionRF')
    .addItem('🔍 Diagnóstico: Ticker Puntual', 'diagnosticarTicker')
    .addItem('🔍 Diagnóstico: Operaciones Partidas en Varias Filas', 'diagnosticarMovimientosDuplicados')
    .addItem('🔍 Diagnóstico: Pagos de Renta/Amortización Implausibles', 'diagnosticarPagosRentaImplausibles')
    .addItem('🔍 Diagnóstico: TIR Renta Fija (agregado vs. por ticker)', 'diagnosticarTIRRentaFija')
    .addItem('🎯 Generar Radar', 'generarRadar')
    .addItem('📈 Cargar Evolución Histórica (IOL, último año)', 'cargarEvolucionHistoricaIOL')
    .addToUi();
}

// ─────────────────────────────────────────────
// ABRIR / CREAR HOJA CONFIG
// ─────────────────────────────────────────────
function abrirConfig() {
  _inicializarConfig();
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(HOJAS.CONFIG);
  if (sheet) ss.setActiveSheet(sheet);
}

// ─────────────────────────────────────────────
// AUTENTICACIÓN IOL — TOKEN TEMPORAL
// contraseña NUNCA se guarda
// ─────────────────────────────────────────────
function _getTokenIOL() {
  const props       = PropertiesService.getUserProperties();
  const tokenGuard  = props.getProperty('iol_token');
  const tokenExpira = parseInt(props.getProperty('iol_token_expira') || '0');

  // Reutilizar token si todavía es válido
  if (tokenGuard && Date.now() < tokenExpira) return tokenGuard;

  // Token vencido → pedir credenciales. Pero SpreadsheetApp.getUi() en sí
  // ya tira si no hay una sesión interactiva (trigger automático, botón
  // Web App) — sin este chequeo, ese crash quedaba con un mensaje interno
  // de Google ("Cannot call SpreadsheetApp.getUi() from this context")
  // que no decía qué hacer, y algunos llamadores (importarMovimientosIOL)
  // lo atrapaban y devolvían "0 movimientos nuevos" como si no hubiera
  // pasado nada — en vez de avisar que en realidad no se pudo traer nada.
  let ui;
  try {
    ui = SpreadsheetApp.getUi();
  } catch (e) {
    throw new Error(
      'Token IOL vencido (dura 30 min) y no hay una sesión interactiva para ' +
      'reingresar usuario/contraseña — esto pasa en el trigger automático o ' +
      'el botón del celular. Iniciá sesión desde la página web (el mismo ' +
      'link del botón "Actualizar Todo" tiene un formulario de acceso IOL ' +
      'arriba) o corré "Actualizar Todo" desde el menú de la planilla.'
    );
  }
  ui.alert(
    '🔐 Acceso IOL',
    'El token venció. Se pedirán usuario y contraseña.\n\n' +
    'La contraseña NO se guarda — solo se usa para obtener el token (válido 30 min).',
    ui.ButtonSet.OK
  );

  const respU = ui.prompt('🔐 Usuario IOL', 'Ingresá tu email:', ui.ButtonSet.OK_CANCEL);
  if (respU.getSelectedButton() !== ui.Button.OK) throw new Error('Cancelado por el usuario.');
  const usuario = respU.getResponseText().trim();

  const respP = ui.prompt('🔐 Contraseña IOL', 'Ingresá tu contraseña (no se guardará):', ui.ButtonSet.OK_CANCEL);
  if (respP.getSelectedButton() !== ui.Button.OK) throw new Error('Cancelado por el usuario.');
  const password = respP.getResponseText().trim();

  return _solicitarTokenIOL(usuario, password);
}

// Hace el pedido de token en sí (POST a /token) y lo guarda — separado
// de _getTokenIOL() para que también lo pueda usar el login desde la
// página web (v3.32, ver doGet/loginIOL), que junta usuario/contraseña
// con un formulario HTML en vez de SpreadsheetApp.getUi().prompt(), que
// no existe fuera de una sesión interactiva con la planilla abierta.
// La contraseña NUNCA se guarda acá tampoco — se usa una sola vez para
// este pedido y se descarta apenas termina la función.
function _solicitarTokenIOL(usuario, password) {
  const props = PropertiesService.getUserProperties();

  const resp = UrlFetchApp.fetch(`${IOL_BASE}/token`, {
    method:  'POST',
    payload: `grant_type=password&username=${encodeURIComponent(usuario)}&password=${encodeURIComponent(password)}`,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    muteHttpExceptions: true,
  });

  if (resp.getResponseCode() !== 200) {
    throw new Error('Error al autenticar en IOL (HTTP ' + resp.getResponseCode() + '):\n' + resp.getContentText());
  }

  const data = JSON.parse(resp.getContentText());
  if (!data.access_token) throw new Error('IOL no devolvió token. Respuesta:\n' + resp.getContentText());

  // Guardar SOLO el token, con expiración (30 min menos 1 min de margen)
  props.setProperty('iol_token',        data.access_token);
  props.setProperty('iol_token_expira', String(Date.now() + 1740000));

  return data.access_token;
}

function _fetchIOL(endpoint, method, payload) {
  const token  = _getTokenIOL();
  const opts   = {
    method:  method || 'GET',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    muteHttpExceptions: true,
  };
  if (payload) opts.payload = JSON.stringify(payload);

  const resp   = UrlFetchApp.fetch(`${IOL_BASE}${endpoint}`, opts);
  const codigo = resp.getResponseCode();
  const texto  = resp.getContentText();

  if (codigo === 401) {
    // Token rechazado → limpiar para que la próxima vez pida credenciales
    PropertiesService.getUserProperties().deleteProperty('iol_token');
    throw new Error('Token rechazado por IOL. Volvé a ejecutar para ingresar credenciales.');
  }
  if (codigo !== 200) throw new Error(`IOL API error ${codigo} (${endpoint}): ${texto.substring(0, 200)}`);

  return JSON.parse(texto);
}

// ─────────────────────────────────────────────
// FETCH EN BATCH — pide varios endpoints IOL en paralelo
// (más eficiente que un fetch por ticker cuando hay varias posiciones)
// ─────────────────────────────────────────────
function _fetchIOLBatch(endpoints) {
  const resultado = {};
  if (!endpoints || endpoints.length === 0) return resultado;

  let token;
  try {
    token = _getTokenIOL();
  } catch(e) {
    Logger.log('Error obteniendo token para batch: ' + e.message);
    return resultado;
  }

  const requests = endpoints.map(ep => ({
    url:     `${IOL_BASE}${ep}`,
    method:  'get',
    headers: { 'Authorization': `Bearer ${token}` },
    muteHttpExceptions: true,
  }));

  let responses;
  try {
    responses = UrlFetchApp.fetchAll(requests);
  } catch(e) {
    Logger.log('Error en fetchAll IOL: ' + e.message);
    return resultado;
  }

  responses.forEach((resp, i) => {
    const ep = endpoints[i];
    if (resp.getResponseCode() !== 200) { resultado[ep] = null; return; }
    try {
      resultado[ep] = JSON.parse(resp.getContentText());
    } catch(e) {
      resultado[ep] = null;
    }
  });

  return resultado;
}

// ─────────────────────────────────────────────
// CONFIGURAR ACCESO (primera vez)
// ─────────────────────────────────────────────
function configurarAccesoIOL() {
  const ui = SpreadsheetApp.getUi();
  try {
    // Limpiar token viejo
    const props = PropertiesService.getUserProperties();
    props.deleteProperty('iol_token');
    props.deleteProperty('iol_token_expira');

    // Intentar obtener token nuevo
    _getTokenIOL();
    ui.alert('✅ Acceso configurado correctamente.\n\nEl token dura 30 minutos. La próxima vez que venza, se pedirán las credenciales de nuevo automáticamente.');
  } catch(e) {
    ui.alert('❌ Error: ' + e.message);
  }
}

// ─────────────────────────────────────────────
// ACTUALIZAR MEP (reemplaza CCL)
// ─────────────────────────────────────────────
function _actualizarMEP() {
  try {
    const ss    = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(HOJAS.CCL);
    if (!sheet) return;

    // Detectar última fecha cargada en la hoja
    const datosHoja = sheet.getDataRange().getValues();
    let ultimaFecha = null;
    for (let i = 1; i < datosHoja.length; i++) {
      const val = datosHoja[i][0];
      let f = null;
      if (val instanceof Date && !isNaN(val)) f = _fmtFecha(val);
      else if (typeof val === 'string' && val.includes('/')) {
        const p = val.split('/');
        if (p.length === 3) f = `${p[2]}-${p[1].padStart(2,'0')}-${p[0].padStart(2,'0')}`;
      } else if (typeof val === 'string' && val.match(/^\d{4}-\d{2}-\d{2}$/)) {
        f = val;
      }
      if (f && (!ultimaFecha || f > ultimaFecha)) ultimaFecha = f;
    }

    // Traer histórico completo de la API
    const resp = UrlFetchApp.fetch(
      'https://api.argentinadatos.com/v1/cotizaciones/dolares/bolsa',
      { muteHttpExceptions: true }
    );
    if (resp.getResponseCode() !== 200) {
      Logger.log('Error MEP API: HTTP ' + resp.getResponseCode());
      return;
    }

    const datos = JSON.parse(resp.getContentText());

    // Filtrar solo fechas nuevas
    const fechasExistentes = new Set(
      datosHoja.slice(1).map(f => {
        const val = f[0];
        if (val instanceof Date && !isNaN(val)) return _fmtFecha(val);
        if (typeof val === 'string') return val.includes('/') 
          ? val.split('/').reverse().join('-') 
          : val;
        return '';
      }).filter(Boolean)
    );

    const nuevasFilas = [];
    datos.forEach(d => {
      const fecha = d.fecha; // formato YYYY-MM-DD
      if (!fecha || fechasExistentes.has(fecha)) return;
      const compra = parseFloat(d.compra) || 0;
      const venta  = parseFloat(d.venta)  || 0;
      if (!compra && !venta) return;
      nuevasFilas.push([fecha, (compra + venta) / 2]);
    });

    if (nuevasFilas.length > 0) {
      const startRow = sheet.getLastRow() + 1;
      sheet.getRange(startRow, 1, nuevasFilas.length, 2).setValues(nuevasFilas);
      sheet.getRange(startRow, 1, nuevasFilas.length, 1).setNumberFormat('yyyy-mm-dd');
      // Ordenar descendente
      sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).sort({ column: 1, ascending: false });
      Logger.log('MEP: ' + nuevasFilas.length + ' días nuevos agregados.');
    } else {
      Logger.log('MEP: ya actualizado.');
    }

  } catch(e) {
    Logger.log('Error actualizando MEP: ' + e.message);
  }
}

// ─────────────────────────────────────────────
// OBTENER MEP ACTUAL (última fila de CCL)
// ─────────────────────────────────────────────
function _getMEPActual() {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(HOJAS.CCL);
  if (!sheet) return 0;
  const datos = sheet.getDataRange().getValues();
  for (let i = 1; i < datos.length; i++) {
    const v = parseFloat(datos[i][1]);
    if (v > 0) return v;
  }
  return 0;
}

// ─────────────────────────────────────────────
// IMPORTAR MOVIMIENTOS DESDE API IOL
// ─────────────────────────────────────────────
function importarMovimientosIOL() {
  const ss       = SpreadsheetApp.getActiveSpreadsheet();
  const sheetMov = ss.getSheetByName(HOJAS.MOVIMIENTOS);
  if (!sheetMov) throw new Error('No existe la hoja "Movimientos".');

  // Leer movimientos existentes para deduplicar
  const datos   = sheetMov.getDataRange().getValues();
  const nrosMov = new Set(
    datos.slice(1).map(f => String(f[0]).trim()).filter(Boolean)
  );

  // Detectar fecha más reciente ya cargada
let maxFecha = null;
datos.slice(1).forEach(fila => {
  const val = fila[3];
  let fechaObj = null;
  if (val instanceof Date && !isNaN(val)) {
    fechaObj = val;
  } else if (typeof val === 'number' && val > 40000) {
    fechaObj = new Date((val - 25569) * 86400 * 1000);
  } else if (typeof val === 'string' && val.includes('/')) {
    const p = val.split('/');
    if (p.length === 3) fechaObj = new Date(p[2], p[1]-1, p[0]);
  }
  if (fechaObj && !isNaN(fechaObj)) {
    const fd = _fmtFecha(fechaObj);
    if (fd && (!maxFecha || fd > maxFecha)) maxFecha = fd;
  }
});

  // Desde 7 días antes del último mov, o 90 días si no hay datos
  let desde;
  if (maxFecha) {
    const d = new Date(maxFecha + 'T12:00:00Z');
    d.setDate(d.getDate() - 7);
    desde = _fmtFecha(d);
  } else {
    const d = new Date();
    d.setDate(d.getDate() - 90);
    desde = _fmtFecha(d);
  }
  const hasta = _fmtFecha(new Date());

  // Traer operaciones de la API
  let operaciones = [];
  try {
    operaciones = _fetchIOL(
      `/api/operaciones?fechaDesde=${desde}&fechaHasta=${hasta}`
  );
    if (!Array.isArray(operaciones)) operaciones = [];
  } catch(e) {
    // v3.31: antes devolvía 0 acá — "0 movimientos nuevos" se mostraba
    // como si hubiera funcionado, cuando en realidad el fetch a IOL había
    // fallado (típicamente token vencido sin sesión interactiva para
    // renovarlo, desde el trigger o el botón del celular). Ahora se
    // relanza para que actualizarTodo()/actualizarTodoSilencioso() lo
    // reporten como error real, no como "todo al día".
    Logger.log('Error importando movimientos: ' + e.message);
    throw e;
  }

  // Convertir al formato de la hoja Movimientos
  const nuevasFilas = [];
  const mepActual   = _getMEPActual();
  const eqMap       = _cargarEquivalencias();

  operaciones.forEach(op => {
    // Solo terminadas
    if (String(op.estado || '').toLowerCase() !== 'terminada') return;

    const nroMov = String(op.numero || '').trim();
    if (!nroMov || nrosMov.has(nroMov)) return;

    const simbolo      = String(op.simbolo || '').trim();
    const esUSDSufijo   = simbolo.endsWith(' US$');
    const ticker        = simbolo.replace(/ US\$$/, '').trim();
    const tipo  = String(op.tipo || '').trim();
    const esIngreso = tipo === 'Pago de Renta' || tipo === 'Pago de Dividendos' || tipo === 'Pago de Amortización';
    // v3.40: regla general de moneda (ver mismo cambio en procesarMovimientos()).
    // En ingresos (Renta/Dividendos/Amortización) la moneda es la del
    // sufijo " US$" crudo de la API — un ticker puede operarse en dólares
    // y pagar el cupón en pesos vía agente de pago local, o viceversa
    // (GD29/PBA25/BDC24), así que NO se infiere de Equivalencias acá.
    // En Compra/Venta/FCI/Transferencias el sufijo " US$" no aparece en
    // la API — ahí sigue valiendo el cruce contra Equivalencias: muchos
    // CEDEARs USD (GOGLD, IBITD, METAD, ...) no traen el sufijo y sin
    // este cruce su precio (ya en USD) se volvía a dividir por el MEP.
    const esUSD = esIngreso ? esUSDSufijo : (esUSDSufijo || (eqMap[ticker] && eqMap[ticker].moneda === 'USD'));

    // Construir tipo en formato que ya parsea _parseTipo
    let tipoMov = '';
    if (['Compra', 'Venta'].includes(tipo)) {
      tipoMov = `${tipo}(${ticker})`;
    } else if (tipo === 'Pago de Renta') {
      tipoMov = esUSD ? `Pago de Renta(${ticker} US$)` : `Pago de Renta(${ticker})`;
    } else if (tipo === 'Pago de Dividendos') {
      tipoMov = esUSD ? `Pago de Dividendos(${ticker} US$)` : `Pago de Dividendos(${ticker})`;
    } else if (tipo === 'Pago de Amortización') {
      tipoMov = esUSD ? `Pago de Amortización(${ticker} US$)` : `Pago de Amortización(${ticker})`;
    } else if (tipo === 'Rescate FCI') {
      tipoMov = `Rescate FCI(${ticker})`;
    } else if (tipo.includes('Suscripción') || tipo.includes('Suscripcion')) {
      tipoMov = `Suscripción FCI(${ticker})`;
    } else if (tipo.includes('Transferencia')) {
      tipoMov = tipo.includes('IN') ? `Transferencia de Titulos IN - (${ticker})` : `Transferencia de Titulos OUT - (${ticker})`;
    } else {
      tipoMov = tipo;
    }

    const fecha     = op.fechaOperada || op.fechaOrden || '';
    const fechaFmt  = fecha ? fecha.split('T')[0].split('-').reverse().join('/') : '';
    const cantidad  = op.cantidadOperada ?? 0;
    const precio    = op.precioOperado   ?? 0;
    const monto     = op.montoOperado    ?? 0;
    const tipoCuenta = esUSD
      ? 'Inversion Argentina Dolares'
      : 'Inversion Argentina Pesos';

    nuevasFilas.push([
      nroMov,      // A: Nro. de Mov.
      op.numeroBoleto ?? 0, // B: Nro. de Boleto
      tipoMov,     // C: Tipo Mov.
      fechaFmt,    // D: Concert.
      fechaFmt,    // E: Liquid.
      'Terminada', // F: Est
      cantidad,    // G: Cant. titulos
      precio,      // H: Precio
      0,           // I: Comis. (no disponible en API)
      0,           // J: Iva Com.
      0,           // K: Otros Imp.
      monto,       // L: Monto
      '',          // M: Observaciones
      tipoCuenta,  // N: Tipo Cuenta
    ]);
    nrosMov.add(nroMov);
  });

  if (nuevasFilas.length > 0) {
    sheetMov.getRange(sheetMov.getLastRow() + 1, 1, nuevasFilas.length, 14)
      .setValues(nuevasFilas);
    Logger.log(`${nuevasFilas.length} movimientos nuevos importados.`);
  }

  return nuevasFilas.length;
}

// ─────────────────────────────────────────────
// REPARAR "TIPO CUENTA" MAL ETIQUETADO EN MOVIMIENTOS YA IMPORTADOS
// Corrige filas que quedaron con "Inversion Argentina Pesos" para un
// ticker cuya moneda real es USD (según Equivalencias) — el bug de
// importarMovimientosIOL() que hacía esto ya está arreglado para
// importaciones nuevas, pero esto corrige lo que ya se cargó antes.
// Solo toca la etiqueta de moneda; el precio/monto que trajo la API no
// se toca (ya estaba bien, era la etiqueta la que confundía a
// procesarMovimientos() y hacía dividir por el MEP un precio que ya
// estaba en USD).
// ─────────────────────────────────────────────
function repararTipoCuentaMovimientos() {
  const ui   = SpreadsheetApp.getUi();
  const ss   = SpreadsheetApp.getActiveSpreadsheet();
  const sheetMov = ss.getSheetByName(HOJAS.MOVIMIENTOS);
  if (!sheetMov) { ui.alert('No existe la hoja "Movimientos".'); return; }

  const eqMap = _cargarEquivalencias();
  const datos = sheetMov.getDataRange().getValues();

  let hFila = 0;
  for (let i = 0; i < Math.min(datos.length, 10); i++) {
    const filaStr = datos[i].map(c => String(c)).join('|');
    if (filaStr.includes('Nro') && filaStr.includes('Tipo Mov')) { hFila = i; break; }
  }

  const headers = datos[hFila].map(h => String(h).trim());
  const col = (prefijo) => headers.findIndex(h => h.startsWith(prefijo));
  const C = { tipo: col('Tipo Mov'), cuenta: col('Tipo Cuenta') };
  if (C.tipo === -1 || C.cuenta === -1) {
    ui.alert('No se encontraron las columnas "Tipo Mov." / "Tipo Cuenta" en Movimientos.');
    return;
  }

  let corregidas = 0;
  const detalle = [];
  for (let i = hFila + 1; i < datos.length; i++) {
    const tipoRaw = String(datos[i][C.tipo] || '');
    if (!tipoRaw) continue;

    const { ticker } = _parseTipo(tipoRaw);
    if (!ticker) continue;

    const eq = eqMap[ticker];
    if (!eq || eq.moneda !== 'USD') continue; // no es un ticker de moneda USD conocido

    const cuentaActual = String(datos[i][C.cuenta] || '');
    const yaEsUSD = cuentaActual.includes('Dolares') || cuentaActual.includes('Dólares');
    if (yaEsUSD) continue; // ya está bien etiquetado

    sheetMov.getRange(i + 1, C.cuenta + 1).setValue('Inversion Argentina Dolares');
    corregidas++;
    if (detalle.length < 30) detalle.push(`Fila ${i + 1}: ${tipoRaw}`);
  }

  if (corregidas === 0) {
    ui.alert('✅ No se encontró ningún movimiento con "Tipo Cuenta" mal etiquetado.');
  } else {
    ui.alert(
      `🔧 Se corrigieron ${corregidas} movimiento(s) que decían "Inversion Argentina ` +
      `Pesos" siendo de un ticker en USD (bug de importarMovimientosIOL en tickers ` +
      `terminados en D sin sufijo " US$", como GOGLD/IBITD).\n\n` +
      `Corré "🔄 Actualizar Todo" ahora para recalcular todo con los precios correctos.\n\n` +
      `Ejemplos corregidos:\n` + detalle.join('\n') +
      (corregidas > detalle.length ? `\n... y ${corregidas - detalle.length} más.` : '')
    );
  }
}

// ─────────────────────────────────────────────
// REPARAR TICKER_BASE INCONSISTENTE EN EQUIVALENCIAS
// Un ticker USD terminado en "D" (ej. AL29D) debería tener el mismo
// Ticker_Base que su par en pesos (ej. AL29), para que se consoliden
// como UNA sola posición (igual que ya está bien AL30/AL30D). Si en vez
// de eso el "D" apunta a sí mismo como Ticker_Base, comprar en un lado y
// vender en el otro deja una posición fantasma que nunca se cierra —
// aunque en la realidad ya se vendió todo.
// ─────────────────────────────────────────────
function repararTickerBaseEquivalencias() {
  const ui    = SpreadsheetApp.getUi();
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(HOJAS.EQUIVALENCIAS);
  if (!sheet) { ui.alert('No existe la hoja "Equivalencias".'); return; }

  const datos = sheet.getDataRange().getValues();
  const porTicker = {}; // ticker_iol -> { fila (1-indexed en la hoja), tickerBase, moneda }
  datos.slice(1).forEach((fila, i) => {
    const ticker = String(fila[0] || '').trim();
    if (!ticker) return;
    porTicker[ticker] = { fila: i + 2, tickerBase: String(fila[1] || '').trim(), moneda: String(fila[4] || '').trim() };
  });

  let corregidas = 0;
  const detalle = [];
  Object.entries(porTicker).forEach(([ticker, info]) => {
    if (!ticker.endsWith('D') || info.moneda !== 'USD') return;
    const baseCandidata = ticker.slice(0, -1);
    const infoBase = porTicker[baseCandidata];
    if (!infoBase || infoBase.moneda === 'USD') return; // no es el par ARS/USD esperado
    if (info.tickerBase === infoBase.tickerBase) return; // ya está bien

    sheet.getRange(info.fila, 2).setValue(infoBase.tickerBase);
    corregidas++;
    detalle.push(`${ticker}: Ticker_Base '${info.tickerBase}' → '${infoBase.tickerBase}'`);
  });

  if (corregidas === 0) {
    ui.alert('✅ No se encontró ningún par ARS/USD con Ticker_Base inconsistente.');
  } else {
    ui.alert(
      `🔧 Se corrigieron ${corregidas} ticker(s) en Equivalencias cuyo Ticker_Base no ` +
      `coincidía con el de su par en pesos (quedaban como posiciones separadas en vez ` +
      `de consolidarse en una sola).\n\n` +
      `Corré "🔄 Actualizar Todo" ahora para recalcular Posiciones con esto corregido.\n\n` +
      detalle.join('\n')
    );
  }
}

// ─────────────────────────────────────────────
// LEER INGRESOS_EGRESOS MANUALES
// ─────────────────────────────────────────────
function _leerIngresosEgresos() {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(HOJAS.INGRESOS_EGRESOS);
  if (!sheet) return [];

  // v3.39: antes se usaba _getMEPActual() (el MEP de HOY) para convertir
  // CUALQUIER depósito/extracción en pesos, sin importar de qué fecha
  // fuera — a pesar de que Portfolio dice "usando MEP histórico para
  // convertir depósitos en ARS". Con el peso devaluándose con el tiempo,
  // un depósito viejo convertido al MEP de hoy sale sistemáticamente más
  // chico en dólares de lo que realmente fue, subestimando el total
  // depositado e inflando el TIR. Ahora usa el MEP de la fecha real del
  // depósito (mismo helper _getCCL que ya usa procesarMovimientos()).
  const mepMap = _cargarCCL();
  const datos = sheet.getDataRange().getValues();
  const resultado = [];

  datos.slice(1).forEach(fila => {
    const fecha   = _fmtFecha(fila[0]);
    const tipo    = String(fila[1] || '').trim().toLowerCase();
    const monto   = _num(fila[2]);
    const moneda  = String(fila[3] || '').trim().toUpperCase();
    if (!fecha || !monto) return;

    const mep      = _getCCL(fecha, mepMap);
    const montoUSD = moneda === 'USD' ? monto : (mep > 0 ? monto / mep : 0);
    resultado.push({
      fecha,
      tipo:     tipo.includes('dep') ? 'DEPOSITO' : 'EXTRACCION',
      montoUSD: tipo.includes('dep') ? -Math.abs(montoUSD) : Math.abs(montoUSD),
      moneda,
      montoOriginal: monto,
    });
  });

  return resultado;
}

// ─────────────────────────────────────────────
// ACTUALIZAR SALDO DESDE API IOL
// ─────────────────────────────────────────────
function _actualizarSaldoIOL() {
  try {
    const data  = _fetchIOL('/api/v2/estadocuenta');
    const props = PropertiesService.getUserProperties();

    let saldoUSD = 0;
    let saldoARS = 0;

    if (Array.isArray(data.cuentas)) {
      data.cuentas.forEach(cuenta => {
        // Sin tildes antes de comparar — "dólar" con acento no matcheaba
        // "dolar" y podía dejar cuentas en USD sin sumar.
        const moneda = String(cuenta.moneda || '')
          .toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const disp   = parseFloat(cuenta.disponible || 0);
        if (moneda.includes('dolar')) {
          saldoUSD += disp;
        } else {
          saldoARS += disp;
        }
      });
    }

    // v3.38: antes solo se guardaba si daba >0 — si gastás todo el saldo
    // de una moneda, la API devuelve 0 correctamente, pero ese 0 nunca
    // se guardaba y Portfolio/Flujos_TIR/Radar seguían usando el ÚLTIMO
    // saldo viejo (positivo) para siempre. Si llegamos hasta acá es
    // porque la consulta a la API ya funcionó (un error real corta antes,
    // en el catch de _fetchIOL) — un 0 genuino hay que guardarlo igual.
    props.setProperty('saldo_usd', String(saldoUSD));
    props.setProperty('saldo_ars', String(saldoARS));

    Logger.log(`Saldo: USD ${saldoUSD} | ARS ${saldoARS}`);
    return { usd: saldoUSD, ars: saldoARS };

  } catch(e) {
    Logger.log('Error actualizarSaldoIOL: ' + e.message);
    throw e;
  }
}

// ─────────────────────────────────────────────
// OBTENER PRECIOS DESDE API IOL
// devuelve mapa { tickerBase: { precioUSD, precioARS } }
// ─────────────────────────────────────────────
function _obtenerPreciosIOL() {
  const mep      = _getMEPActual();
  const eqMap    = _cargarEquivalencias();
  const tickerUSDMap = _cargarTickerUSD();
  const precios  = {};

  // 1. Traer portfolio completo para tener precios ARS de todos
  let portfolio = [];
  try {
    const data = _fetchIOL('/api/portafolio');
    portfolio  = data.activos || [];
  } catch(e) {
    Logger.log('Error obteniendo portfolio: ' + e.message);
  }

  // Mapa símbolo → ultimoPrecio ARS del portfolio
  const preciosARS = {};
  portfolio.forEach(activo => {
    const simbolo = String(activo.titulo?.simbolo || '').trim();
    if (simbolo) preciosARS[simbolo] = parseFloat(activo.ultimoPrecio || 0);
  });

  // Cantidad REAL que informa IOL hoy, resuelta a tickerBase (sumando si el
  // mismo activo está tenido en ARS y en USD a la vez). Sirve para detectar
  // splits / cambios de ratio de CEDEAR: si no coincide con lo que da la
  // suma de movimientos históricos, algo pasó entre la compra y hoy que no
  // está reflejado en Movimientos (split, canje, ajuste de ratio, etc.).
  const cantidadIOL = {};
  portfolio.forEach(activo => {
    const simboloIOL = String(activo.titulo?.simbolo || '').trim();
    if (!simboloIOL) return;
    const eq         = eqMap[simboloIOL] || {};
    const tickerBase = eq.tickerBase || simboloIOL;
    // El nombre exacto del campo puede variar según la versión de la API;
    // se prueban las variantes más comunes antes de descartar el activo.
    const cant = parseFloat(activo.cantidad ?? activo.cantidadDisponible ?? activo.cantidadValorizada);
    if (!isNaN(cant)) cantidadIOL[tickerBase] = (cantidadIOL[tickerBase] || 0) + cant;
  });

  // 2. Para cada ticker base, obtener precio USD directo si tiene versión D
  // Si no, usar precioARS / MEP
  const tickersBase = new Set([
    ...Object.keys(preciosARS),
    ...Object.keys(tickerUSDMap),
    ...Object.keys(cantidadIOL),
  ]);

  // Pedir todas las cotizaciones USD directas de una sola vez (batch)
  // en lugar de un fetch secuencial por ticker.
  const endpointDe = {}; // tickerBase → endpoint
  const endpoints  = [];
  tickersBase.forEach(tickerBase => {
    const tickerD = tickerUSDMap[tickerBase];
    if (!tickerD) return;
    const ep = `/api/BCBA/Titulos/${tickerD}/Cotizacion`;
    endpointDe[tickerBase] = ep;
    endpoints.push(ep);
  });
  const respuestasD = _fetchIOLBatch(endpoints);

  tickersBase.forEach(tickerBase => {
    const tickerD   = tickerUSDMap[tickerBase];
    const precioARS = preciosARS[tickerBase] || 0;
    let   precioUSD = 0;

    if (tickerD) {
      // Tiene versión D → cotización directa en USD
      const data = respuestasD[endpointDe[tickerBase]];
      precioUSD  = data ? (parseFloat(data.ultimoPrecio) || 0) : 0;
      if (!precioUSD) {
        // Fallback: usar ARS / MEP
        precioUSD = mep > 0 && precioARS > 0 ? precioARS / mep : 0;
      }
    } else {
      // Sin versión D → ARS / MEP
      precioUSD = mep > 0 && precioARS > 0 ? precioARS / mep : 0;
    }

    precios[tickerBase] = {
      precioUSD, precioARS,
      cantidadIOL: cantidadIOL[tickerBase] != null ? cantidadIOL[tickerBase] : null,
    };
  });

  return precios;
}

// ─────────────────────────────────────────────
// ACTUALIZAR TODO
// ─────────────────────────────────────────────
// El trabajo real vive acá, sin ningún SpreadsheetApp.getUi() — así se
// puede llamar tanto desde el menú (actualizarTodo, con alerts) como
// desde un trigger por tiempo (actualizarTodoProgramado, sin UI — un
// trigger headless no tiene UI y getUi() ahí tira error, matando todo
// el run en la primera línea si no se separa así).
function _actualizarTodoCore() {
  const resultado = { nuevos: 0, saldoInfo: '', error: null };

  // v3.41: sin lock, el botón del celu y el trigger diario podían correr
  // al mismo tiempo y pisarse entre sí — importarMovimientosIOL() no es
  // atómico (lee movimientos existentes, pega los nuevos en otra
  // llamada), así que dos corridas superpuestas podían duplicar filas en
  // Movimientos o dejar Historial/Posiciones a medio escribir. Con
  // LockService, si ya hay una actualización en curso, la segunda se
  // corta acá en vez de competir por las mismas hojas.
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    resultado.error = 'Ya hay otra actualización en curso (botón del celu o el trigger diario) — esperá un minuto y probá de nuevo.';
    return resultado;
  }

  try {
    return _actualizarTodoSinLock(resultado);
  } finally {
    lock.releaseLock();
  }
}

function _actualizarTodoSinLock(resultado) {
  // v3.38: antes, cuando el token estaba vencido, el error se tragaba por
  // separado en cada función que pega contra la API (_obtenerPreciosIOL,
  // _fetchIOLBatch) y el script seguía de largo calculando con precios en
  // $0 — Posiciones/Portfolio quedaban PISADOS con valuaciones en cero en
  // vez de conservar el último dato bueno (Radar llegaba a sugerir
  // comprar miles de dólares de más, con el portfolio entero en $0). Esto
  // se iba a disparar justo con el flujo que más se usa ahora (el botón
  // del celu o el trigger diario) cada vez que el token de 30 min ya
  // hubiera vencido al momento de correr.
  // _getTokenIOL() ya sabe pedir credenciales por popup si hay UI (menú)
  // o tirar un error claro si no la hay (trigger/Web App) — se llama acá
  // ANTES de tocar nada, así que si falla (en cualquiera de los dos
  // casos) se corta antes de pisar ningún dato, en vez de descubrirlo
  // recién adentro de calcularPosiciones().
  try {
    _getTokenIOL();
  } catch(e) {
    resultado.error = 'No se pudo confirmar la sesión IOL (' + e.message + ') — no se actualizó ' +
      'nada para no pisar los datos buenos que ya había con valores en $0.';
    return resultado;
  }

  try {
    _actualizarMEP();

    try {
      resultado.nuevos = importarMovimientosIOL();
      Logger.log('Movimientos importados: ' + resultado.nuevos);
    } catch(e) {
      Logger.log('Error en importarMovimientosIOL: ' + e.message + '\n' + e.stack);
      resultado.error = 'importarMovimientosIOL: ' + e.message;
    }

    try {
      const saldo = _actualizarSaldoIOL();
      if (saldo.usd > 0 || saldo.ars > 0) {
        resultado.saldoInfo = `Saldo: USD ${saldo.usd.toFixed(2)} | ARS ${saldo.ars.toLocaleString('es-AR')}`;
      } else {
        // Se pudo consultar pero dio $0 en ambas monedas — puede ser real
        // (nada en efectivo) o una cuenta con un formato de "moneda" que
        // no matchea el parseo. Se deja registrado en vez de quedar en silencio.
        resultado.saldoInfo = '⚠️ Saldo: USD 0.00 | ARS 0 (revisar con 🔍 Diagnóstico: Saldo IOL si no es real)';
      }
    } catch(e) {
      Logger.log('Saldo IOL no disponible: ' + e.message);
      resultado.saldoInfo = '⚠️ Saldo: no se pudo actualizar (' + e.message.substring(0, 100) + ')';
    }

    procesarMovimientos();
    calcularPosiciones();

    // v3.53: deja una "foto" de hoy (valor total + aportes/extracciones del
    // día) en la hoja Evolucion, para poder graficar cómo viene la cartera
    // en el tiempo. No hay forma de reconstruir el pasado con esto solo
    // (recién empieza a acumular de hoy en adelante) — para la historia de
    // hasta un año atrás, ver cargarEvolucionHistoricaIOL().
    try {
      _actualizarEvolucion();
    } catch(e) {
      Logger.log('Error en _actualizarEvolucion: ' + e.message + '\n' + e.stack);
      // No se deja como resultado.error: es una función accesoria, no debe
      // hacer aparecer "❌ Error" en el botón del celu si lo único que
      // falló fue el snapshot de evolución.
    }
  } catch(e) {
    Logger.log('Error en actualizarTodo: ' + e.message + '\n' + e.stack);
    resultado.error = e.message;
  }

  // v3.33: generarRadar() corría SIN protección, afuera del try/catch de
  // arriba — si tiraba algo (ej. una fórmula sobre datos que quedaron a
  // medio actualizar por el error anterior), el error se escapaba crudo
  // hasta el cliente. En el Web App eso se vio como "❌ Error: undefined"
  // (un error sin agarrar no siempre llega con .message al navegador) —
  // sin ninguna pista de qué había fallado. Ahora queda contenido acá y
  // el mensaje real queda visible en el resultado.
  try {
    generarRadar();
  } catch(e) {
    Logger.log('Error en generarRadar: ' + e.message + '\n' + e.stack);
    resultado.error = (resultado.error ? resultado.error + ' | ' : '') + 'generarRadar: ' + e.message;
  }
  return resultado;
}

function actualizarTodo() {
  const ui = SpreadsheetApp.getUi();
  ui.alert('⏳ Iniciando actualización...\n\nEsto puede tardar unos segundos.');
  const r = _actualizarTodoCore();
  if (r.error) {
    ui.alert('❌ Error: ' + r.error);
  } else {
    ui.alert(
      `✅ Actualización completada.\n` +
      `📥 Movimientos nuevos: ${r.nuevos}\n` +
      r.saldoInfo
    );
  }
}

// Versión sin UI para correr desde un trigger automático (ver
// instalarTriggerDiario). Deja constancia de cada corrida como nota en
// Radar!A1 (pasá el mouse por esa celda para ver la última) — así, si
// algo falla en silencio un día, se nota apenas se abre la hoja.
function actualizarTodoSilencioso() {
  const r = _actualizarTodoCore();
  const ahora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  const nota = r.error
    ? `❌ Actualización automática ${ahora}\nError: ${r.error}`
    : `✅ Actualización automática ${ahora}\nMovimientos nuevos: ${r.nuevos}\n${r.saldoInfo}`;
  try {
    const radar = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Radar');
    if (radar) radar.getRange('A1').setNote(nota);
  } catch(e) {
    Logger.log('No se pudo dejar la nota de estado: ' + e.message);
  }
  Logger.log(nota);
  return r;
}

// Función que apunta el trigger de tiempo. Se instala UNA por día (no
// 5 por cada día hábil) y acá adentro se filtra sábado/domingo — más
// simple de instalar/borrar que manejar 5 triggers separados. Correr en
// fin de semana es gratis: no hace nada, sale en la primera línea.
function actualizarTodoProgramado() {
  const hoy = new Date().getDay(); // 0=domingo, 6=sábado
  if (hoy === 0 || hoy === 6) {
    Logger.log('actualizarTodoProgramado: fin de semana, no corre.');
    return;
  }
  actualizarTodoSilencioso();
}

// ─────────────────────────────────────────────
// EVOLUCIÓN — hoja con una fila por día: valor total de la cartera y
// aportes/extracciones de ese día. Sirve para graficar en el Monitor
// Consolidado (monitor_dashboard.js) cómo viene la cartera en el tiempo.
// ─────────────────────────────────────────────
// v3.53: se llama desde _actualizarTodoSinLock() en cada corrida (botón
// del celu, menú o trigger diario) y deja/actualiza la fila de HOY. No
// reescribe el pasado — si corrés "Actualizar Todo" varias veces el mismo
// día, pisa la fila de hoy en vez de duplicarla.
function _actualizarEvolucion() {
  const ss  = SpreadsheetApp.getActiveSpreadsheet();
  const hoy = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');

  const portfolioSheet = ss.getSheetByName(HOJAS.PORTFOLIO);
  if (!portfolioSheet) return;
  let valorTotal = null;
  portfolioSheet.getDataRange().getValues().forEach(f => {
    if (String(f[0] || '').trim() === 'TOTAL PORTFOLIO (USD)') valorTotal = _num(f[1]);
  });
  if (valorTotal === null) return;

  // Aportes/extracciones de HOY: se leen de Flujos_TIR (columna C), que ya
  // junta tanto los depósitos manuales de Ingresos_Egresos como los
  // créditos/débitos reales de IOL, en USD y sin duplicar — así esta
  // función no tiene que repetir esa lógica por su cuenta.
  let aporteUSD = 0, retiroUSD = 0;
  const flujosSheet = ss.getSheetByName(HOJAS.FLUJOS_TIR);
  if (flujosSheet) {
    flujosSheet.getDataRange().getValues().slice(1).forEach(f => {
      if (_fmtFecha(f[0]) !== hoy) return;
      const dep = _num(f[2]); // convención: negativo = depósito, positivo = extracción
      if (dep < 0) aporteUSD += -dep;
      else if (dep > 0) retiroUSD += dep;
    });
  }

  const sh = _getSheet(HOJAS.EVOLUCION);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, 4).setValues([['Fecha', 'Valor Cartera (USD)', 'Aporte (USD)', 'Extracción (USD)']]);
    sh.getRange(1, 1, 1, 4).setFontWeight('bold').setBackground('#1a73e8').setFontColor('white');
  }

  const datos = sh.getDataRange().getValues();
  let filaHoy = -1;
  for (let i = 1; i < datos.length; i++) {
    if (_fmtFecha(datos[i][0]) === hoy) { filaHoy = i + 1; break; }
  }
  const fila = [hoy, Math.round(valorTotal), Math.round(aporteUSD), Math.round(retiroUSD)];
  const filaDestino = filaHoy > 0 ? filaHoy : sh.getLastRow() + 1;
  sh.getRange(filaDestino, 1, 1, 4).setValues([fila]);
  // v3.54: mismo formato que usa cargarEvolucionHistoricaIOL() — sin esto,
  // la fila de hoy quedaba como número pelado (ej. "49764,90239") en vez
  // de "USD 49.765" como el resto de la hoja.
  sh.getRange(filaDestino, 1).setNumberFormat('yyyy-mm-dd');
  sh.getRange(filaDestino, 2, 1, 3).setNumberFormat('"USD" #,##0');
}

// v3.53: carga única de historial — la API de IOL (endpoint de evolución
// de patrimonio) guarda una foto de cada día hábil del último año, algo
// que esta planilla nunca tuvo hasta ahora. Esto pega ese año hacia atrás
// de una sola vez en la hoja Evolucion; de ahí en adelante, cada
// "Actualizar Todo" sigue agregando el día de hoy solo (_actualizarEvolucion
// de arriba). Los valores de abajo son los que devolvió la API de IOL para
// esta cuenta el 19/12/2026 (valuación en USD vía MEP) — no se vuelven a
// pedir solos; si pasa mucho tiempo sin correr esto, lo de más atrás va a
// quedar desactualizado respecto a lo que IOL tenga guardado más adelante
// (eso es normal, solo importa para esta carga inicial).
function cargarEvolucionHistoricaIOL() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(HOJAS.EVOLUCION);

  if (sh && sh.getLastRow() > 1) {
    const resp = ui.alert(
      '⚠️ La hoja Evolucion ya tiene datos',
      'Esto va a pisar todo lo que haya en la hoja "Evolucion" con el historial de ' +
      'hasta un año atrás que devuelve la API de IOL. ¿Continuar?',
      ui.ButtonSet.YES_NO
    );
    if (resp !== ui.Button.YES) return;
  }

  const historico = _EVOLUCION_HISTORICA_IOL;
  const destino = _getSheet(HOJAS.EVOLUCION);
  destino.clearContents();
  destino.getRange(1, 1, 1, 4).setValues([['Fecha', 'Valor Cartera (USD)', 'Aporte (USD)', 'Extracción (USD)']]);
  destino.getRange(1, 1, 1, 4).setFontWeight('bold').setBackground('#1a73e8').setFontColor('white');

  const filas = historico.map(([fecha, valorUSD, depARS, depUSD, retARS, retUSD]) => {
    // Los montos de depósito/retiro que da la API vienen separados en ARS
    // y USD del día — se sumarían usando el MEP de ESE día, pero no vale
    // la pena traer el historial de CCL completo solo para esto: para la
    // carga inicial alcanza con mostrar el monto en USD tal cual lo dio la
    // API (depUSD/retUSD) más, si hubo un depósito en ARS ese día, un aviso
    // en pesos en vez de una conversión — así no se inventa un MEP que no
    // se tiene a mano.
    const aporte  = depUSD + (depARS > 0 ? depARS / _EVOLUCION_MEP_FALLBACK : 0);
    const retiro  = retUSD + (retARS > 0 ? retARS / _EVOLUCION_MEP_FALLBACK : 0);
    return [fecha, valorUSD, aporte, retiro];
  });
  destino.getRange(2, 1, filas.length, 4).setValues(filas);
  destino.getRange(2, 1, filas.length, 1).setNumberFormat('yyyy-mm-dd');
  destino.getRange(2, 2, filas.length, 3).setNumberFormat('"USD" #,##0');

  ui.alert(`✅ Se cargaron ${filas.length} días de historial (del ${historico[0][0]} al ${historico[historico.length - 1][0]}).\n\n` +
    'Los montos en pesos de depósitos/extracciones se pasaron a USD con un MEP aproximado del período ' +
    '(no exacto día por día) — es solo para esta carga inicial; de acá en adelante cada "Actualizar Todo" ' +
    'va a usar el MEP real de cada día.');
}

// MEP aproximado usado SOLO para convertir a USD los depósitos/extracciones
// en pesos de la carga histórica de arriba (no se tiene el MEP exacto de
// cada uno de esos días a mano sin traer todo el historial de CCL).
const _EVOLUCION_MEP_FALLBACK = 1580;

// Snapshots diarios de valuación de esta cuenta (USD vía MEP) que devolvió
// la API de IOL para 2025-12-19 a 2026-12-18. [fecha, valorUSD, depositoARS,
// depositoUSD, retiroARS, retiroUSD].
const _EVOLUCION_HISTORICA_IOL = [
["2025-12-19",30224,0,0,0,0],
["2025-12-20",30224,0,0,0,0],
["2025-12-21",30224,0,0,0,0],
["2025-12-22",30330,0,0,0,0],
["2025-12-23",30363,0,0,0,0],
["2025-12-24",30389,0,0,0,0],
["2025-12-25",30389,0,0,0,0],
["2025-12-26",30355,0,0,0,0],
["2025-12-27",30355,0,0,0,0],
["2025-12-28",30355,0,0,0,0],
["2025-12-29",30230,0,0,0,0],
["2025-12-30",30302,0,0,0,0],
["2025-12-31",30304,0,0,0,0],
["2026-01-01",30307,0,0,0,0],
["2026-01-02",30201,0,0,0,0],
["2026-01-03",30201,0,0,0,0],
["2026-01-04",30201,0,0,0,0],
["2026-01-05",30447,0,0,0,0],
["2026-01-06",30504,0,0,0,0],
["2026-01-07",30371,0,0,0,0],
["2026-01-08",30368,0,0,0,0],
["2026-01-09",30477,0,0,0,0],
["2026-01-10",30477,0,0,0,0],
["2026-01-11",30477,0,0,0,0],
["2026-01-12",30521,0,0,0,0],
["2026-01-13",30443,0,0,0,0],
["2026-01-14",30410,0,0,0,0],
["2026-01-15",30482,0,0,0,0],
["2026-01-16",30509,0,0,0,0],
["2026-01-17",30509,0,0,0,0],
["2026-01-18",30509,0,0,0,0],
["2026-01-19",30478,0,0,0,0],
["2026-01-20",30272,0,0,0,0],
["2026-01-21",30541,0,0,0,0],
["2026-01-22",30707,0,0,0,0],
["2026-01-23",30807,0,0,0,0],
["2026-01-24",30807,0,0,0,0],
["2026-01-25",30807,0,0,0,0],
["2026-01-26",30893,0,0,0,0],
["2026-01-27",31047,0,0,0,0],
["2026-01-28",31088,0,0,0,0],
["2026-01-29",31031,0,0,0,0],
["2026-01-30",30959,0,0,0,0],
["2026-01-31",30959,0,0,0,0],
["2026-02-01",30966,0,0,0,0],
["2026-02-02",30938,0,0,0,0],
["2026-02-03",31178,1000000,0,0,0],
["2026-02-04",31128,0,0,0,0],
["2026-02-05",30903,0,0,0,0],
["2026-02-06",31271,200000,0,0,0],
["2026-02-07",31271,0,0,0,0],
["2026-02-08",31271,0,0,0,0],
["2026-02-09",31356,0,0,0,0],
["2026-02-10",31426,0,0,0,0],
["2026-02-11",31428,0,0,0,0],
["2026-02-12",31278,0,0,0,0],
["2026-02-13",31252,0,0,0,0],
["2026-02-14",31252,0,0,0,0],
["2026-02-15",31252,0,0,0,0],
["2026-02-16",31252,0,0,0,0],
["2026-02-17",31252,0,0,0,0],
["2026-02-18",31300,0,0,0,0],
["2026-02-19",31257,0,0,0,0],
["2026-02-20",31478,0,0,0,0],
["2026-02-21",31478,0,0,0,0],
["2026-02-22",31478,0,0,0,0],
["2026-02-23",31217,0,0,0,0],
["2026-02-24",31296,0,0,0,0],
["2026-02-25",31404,0,0,0,0],
["2026-02-26",31344,0,0,0,0],
["2026-02-27",31286,0,0,0,0],
["2026-02-28",31286,0,0,0,0],
["2026-03-01",31286,0,0,0,0],
["2026-03-02",31318,0,0,0,0],
["2026-03-03",31169,0,0,0,0],
["2026-03-04",31420,0,0,0,0],
["2026-03-05",37262,0,6000,0,0],
["2026-03-06",37351,0,0,0,0],
["2026-03-07",37351,0,0,0,0],
["2026-03-08",37351,0,0,0,0],
["2026-03-09",37399,0,0,0,0],
["2026-03-10",37393,0,0,0,0],
["2026-03-11",37393,0,0,0,0],
["2026-03-12",37198,0,0,0,0],
["2026-03-13",37142,0,0,0,0],
["2026-03-14",37142,0,0,0,0],
["2026-03-15",37142,0,0,0,0],
["2026-03-16",37455,0,0,0,0],
["2026-03-17",37507,0,0,0,0],
["2026-03-18",37357,0,0,0,0],
["2026-03-19",37258,0,0,0,0],
["2026-03-20",37046,0,0,0,0],
["2026-03-21",37046,0,0,0,0],
["2026-03-22",37046,0,0,0,0],
["2026-03-23",37159,0,0,0,0],
["2026-03-24",37159,0,0,0,0],
["2026-03-25",37114,0,0,0,0],
["2026-03-26",36912,0,0,0,0],
["2026-03-27",36597,0,0,0,0],
["2026-03-28",36597,0,0,0,0],
["2026-03-29",36597,0,0,0,0],
["2026-03-30",36671,0,0,0,0],
["2026-03-31",37174,0,0,0,0],
["2026-04-01",37204,0,0,0,0],
["2026-04-02",37204,0,0,0,0],
["2026-04-03",37204,0,0,0,0],
["2026-04-04",37204,0,0,0,0],
["2026-04-05",37204,0,0,0,0],
["2026-04-06",37024,0,0,0,0],
["2026-04-07",37053,0,0,0,0],
["2026-04-08",37743,0,0,0,0],
["2026-04-09",37959,0,0,0,0],
["2026-04-10",38118,0,0,0,0],
["2026-04-11",38118,0,0,0,0],
["2026-04-12",38118,0,0,0,0],
["2026-04-13",38454,0,0,0,0],
["2026-04-14",38965,500000,0,0,0],
["2026-04-15",39068,0,0,0,0],
["2026-04-16",38963,0,0,0,0],
["2026-04-17",38924,0,0,0,0],
["2026-04-18",38924,0,0,0,0],
["2026-04-19",38924,0,0,0,0],
["2026-04-20",38961,0,0,0,0],
["2026-04-21",38963,0,0,0,0],
["2026-04-22",38956,0,0,0,0],
["2026-04-23",38838,0,0,0,0],
["2026-04-24",39058,0,0,0,0],
["2026-04-25",39058,0,0,0,0],
["2026-04-26",39058,0,0,0,0],
["2026-04-27",39078,0,0,0,0],
["2026-04-28",38935,0,0,0,0],
["2026-04-29",38902,0,0,0,0],
["2026-04-30",38934,0,0,0,0],
["2026-05-01",39074,200000,0,0,0],
["2026-05-02",39074,0,0,0,0],
["2026-05-03",39074,0,0,0,0],
["2026-05-04",39026,0,0,0,0],
["2026-05-05",38932,0,0,0,0],
["2026-05-06",39171,0,0,0,0],
["2026-05-07",39220,0,0,0,0],
["2026-05-08",38995,0,0,0,0],
["2026-05-09",38995,0,0,0,0],
["2026-05-10",38995,0,0,0,0],
["2026-05-11",38844,0,0,0,0],
["2026-05-12",38905,0,0,0,0],
["2026-05-13",38926,0,0,0,0],
["2026-05-14",39129,0,0,0,0],
["2026-05-15",38926,0,0,0,0],
["2026-05-16",38926,0,0,0,0],
["2026-05-17",38926,0,0,0,0],
["2026-05-18",38932,0,0,0,0],
["2026-05-19",38911,0,0,0,0],
["2026-05-20",39041,0,0,0,0],
["2026-05-21",39300,0,0,0,0],
["2026-05-22",39313,0,0,0,0],
["2026-05-23",39313,0,0,0,0],
["2026-05-24",39313,0,0,0,0],
["2026-05-25",39313,0,0,0,0],
["2026-05-26",39283,0,0,0,0],
["2026-05-27",39308,0,0,0,0],
["2026-05-28",39377,0,0,0,0],
["2026-05-29",39440,0,0,0,0],
["2026-05-30",39440,0,0,0,0],
["2026-05-31",39440,0,0,0,0],
["2026-06-01",40033,600000,0,0,0],
["2026-06-02",40210,600000,0,0,0],
["2026-06-03",39994,0,0,0,0],
["2026-06-04",40105,0,0,0,0],
["2026-06-05",39652,0,0,0,0],
["2026-06-06",39652,0,0,0,0],
["2026-06-07",39652,0,0,0,0],
["2026-06-08",39715,0,0,0,0],
["2026-06-09",39595,0,0,0,0],
["2026-06-10",39406,0,0,0,0],
["2026-06-11",39604,0,0,0,0],
["2026-06-12",39630,0,0,0,0],
["2026-06-13",39630,0,0,0,0],
["2026-06-14",39630,0,0,0,0],
["2026-06-15",39630,0,0,0,0],
["2026-06-16",39931,0,0,0,0],
["2026-06-17",39573,0,0,0,0],
["2026-06-18",39685,0,0,0,0],
["2026-06-19",39825,0,0,0,0],
["2026-06-20",39825,0,0,0,0],
["2026-06-21",39825,0,0,0,0],
["2026-06-22",39337,0,0,0,0],
["2026-06-23",38927,0,0,0,0],
["2026-06-24",38956,0,0,0,0],
["2026-06-25",38924,0,0,0,0],
["2026-06-26",39269,0,0,0,0],
["2026-06-27",39269,0,0,0,0],
["2026-06-28",39269,0,0,0,0],
["2026-06-29",39460,0,0,0,0],
["2026-06-30",39553,0,0,0,0],
["2026-07-01",39846,0,0,0,0],
["2026-07-02",39885,0,0,0,0],
["2026-07-03",40208,0,0,0,0],
["2026-07-04",40208,0,0,0,0],
["2026-07-05",40208,0,0,0,0],
["2026-07-06",40005,0,0,0,0],
["2026-07-07",39891,0,0,0,0],
["2026-07-08",39840,0,0,0,0],
["2026-07-09",39840,0,0,0,0],
["2026-07-10",40254,0,0,0,0],
["2026-07-11",40254,0,0,0,0],
["2026-07-12",40254,0,0,0,0],
["2026-07-13",40228,0,0,0,0],
["2026-07-14",40362,0,0,0,0],
["2026-07-15",40508,0,0,0,0],
["2026-07-16",40427,0,0,0,0],
["2026-07-17",40327,500000,0,0,0],
["2026-07-18",40327,0,0,0,0],
["2026-07-19",40326,0,0,0,0],
["2026-07-20",40594,0,0,0,0],
["2026-07-21",40733,0,0,0,0],
["2026-07-22",40697,0,0,0,0],
["2026-07-23",40572,0,0,0,0],
["2026-07-24",40605,0,0,0,0],
["2026-07-25",40605,0,0,0,0],
["2026-07-26",40605,0,0,0,0],
["2026-07-27",40551,0,0,0,0],
["2026-07-28",40748,0,0,0,0],
["2026-07-29",40567,0,0,0,0],
["2026-07-30",40871,0,0,0,0],
["2026-07-31",41086,0,0,0,0],
["2026-08-01",41088,0,0,0,0],
["2026-08-02",41088,0,0,0,0],
["2026-08-03",41021,0,0,0,0],
["2026-08-04",41643,0,0,0,0],
["2026-08-05",41698,0,0,0,0],
["2026-08-06",41585,0,0,0,0],
["2026-08-07",41713,0,0,0,0],
["2026-08-08",41713,0,0,0,0],
["2026-08-09",41713,0,0,0,0],
["2026-08-10",42010,0,0,0,0],
["2026-08-11",42313,600000,0,0,0],
["2026-08-12",42044,0,0,0,0],
["2026-08-13",42275,0,0,0,0],
["2026-08-14",42372,0,0,0,0],
["2026-08-15",42372,0,0,0,0],
["2026-08-16",42372,0,0,0,0],
["2026-08-17",42372,0,0,0,0],
["2026-08-18",41995,0,0,0,0],
["2026-08-19",42245,0,0,0,0],
["2026-08-20",42315,0,0,0,0],
["2026-08-21",42525,0,0,0,0],
["2026-08-22",42525,0,0,0,0],
["2026-08-23",42525,0,0,0,0],
["2026-08-24",43206,0,500,0,0],
["2026-08-25",43399,0,0,0,0],
["2026-08-26",43423,0,0,0,0],
["2026-08-27",43627,0,0,0,0],
["2026-08-28",43721,0,0,0,0],
["2026-08-29",43721,0,0,0,0],
["2026-08-30",43721,0,0,0,0],
["2026-08-31",43629,0,0,0,0],
["2026-09-01",43955,1000000,0,0,0],
["2026-09-02",44421,0,0,0,0],
["2026-09-03",44589,0,0,0,0],
["2026-09-04",44428,0,0,0,0],
["2026-09-05",44428,0,0,0,0],
["2026-09-06",44428,0,0,0,0],
["2026-09-07",44526,0,0,0,0],
["2026-09-08",44287,0,0,0,0],
["2026-09-09",45409,2000000,0,0,0],
["2026-09-10",45397,0,0,0,0],
["2026-09-11",45321,0,0,0,0],
["2026-09-12",45321,0,0,0,0],
["2026-09-13",45321,0,0,0,0],
["2026-09-14",45427,0,0,0,0],
["2026-09-15",45198,0,0,0,0],
["2026-09-16",44898,0,0,0,0],
["2026-09-17",45064,0,0,0,0],
["2026-09-18",44894,0,0,0,0],
["2026-09-19",44894,0,0,0,0],
["2026-09-20",44894,0,0,0,0],
["2026-09-21",45556,0,0,0,0],
["2026-09-22",45440,0,0,0,0],
["2026-09-23",45207,0,0,0,0],
["2026-09-24",45304,0,0,0,0],
["2026-09-25",45213,0,0,0,0],
["2026-09-26",45213,0,0,0,0],
["2026-09-27",45213,0,0,0,0],
["2026-09-28",44651,0,0,0,0],
["2026-09-29",44812,0,0,0,0],
["2026-09-30",44794,0,0,0,0],
["2026-10-01",46710,3000000,0,0,0],
["2026-10-02",46961,0,0,0,0],
["2026-10-03",46961,0,0,0,0],
["2026-10-04",46961,0,0,0,0],
["2026-10-05",47728,0,0,0,0],
["2026-10-06",47769,0,0,0,0],
["2026-10-07",47771,0,0,0,0],
["2026-10-08",47699,0,0,0,0],
["2026-10-09",48095,0,0,0,0],
["2026-10-10",48095,0,0,0,0],
["2026-10-11",48095,0,0,0,0],
["2026-10-12",48095,0,0,0,0],
["2026-10-13",48131,0,0,0,0],
["2026-10-14",47707,0,0,0,0],
["2026-10-15",47952,0,0,0,0],
["2026-10-16",47475,0,0,0,0],
["2026-10-17",47475,0,0,0,0],
["2026-10-18",47475,0,0,0,0],
["2026-10-19",47561,0,0,0,0],
["2026-10-20",47604,0,0,0,0],
["2026-10-21",47660,0,0,0,0],
["2026-10-22",47184,0,0,0,0],
["2026-10-23",47250,0,0,0,0],
["2026-10-24",47250,0,0,0,0],
["2026-10-25",47250,0,0,0,0],
["2026-10-26",46784,0,0,0,0],
["2026-10-27",46662,0,0,0,0],
["2026-10-28",46350,0,0,0,0],
["2026-10-29",46642,1000000,0,0,0],
["2026-10-30",46211,0,0,0,0],
["2026-10-31",46211,0,0,0,0],
["2026-11-01",46211,0,0,0,0],
["2026-11-02",46126,0,0,0,0],
["2026-11-03",46399,0,0,0,0],
["2026-11-04",47256,0,0,0,0],
["2026-11-05",46193,1000000,0,0,0],
["2026-11-06",46345,0,0,0,0],
["2026-11-07",46345,0,0,0,0],
["2026-11-08",46345,0,0,0,0],
["2026-11-09",46345,0,0,0,0],
["2026-11-10",46345,0,0,0,0],
["2026-11-11",46809,0,0,0,0],
["2026-11-12",46377,0,0,0,0],
["2026-11-13",46569,0,0,0,0],
["2026-11-14",46569,0,0,0,0],
["2026-11-15",46569,0,0,0,0],
["2026-11-16",45648,0,0,0,0],
["2026-11-17",45274,0,0,0,0],
["2026-11-18",44774,0,0,0,0],
["2026-11-19",43972,0,0,0,0],
["2026-11-20",42683,0,0,0,0],
["2026-11-21",42683,0,0,0,0],
["2026-11-22",42683,0,0,0,0],
["2026-11-23",42683,0,0,0,0],
["2026-11-24",44050,0,0,0,0],
["2026-11-25",44279,0,0,0,0],
["2026-11-26",44857,0,0,0,0],
["2026-11-27",44879,0,0,0,0],
["2026-11-28",44879,0,0,0,0],
["2026-11-29",44879,0,0,0,0],
["2026-11-30",45052,0,0,0,0],
["2026-12-01",45322,0,0,0,0],
["2026-12-02",45086,0,0,0,0],
["2026-12-03",44537,0,0,0,0],
["2026-12-04",44067,0,0,0,0],
["2026-12-05",44067,0,0,0,0],
["2026-12-06",44067,0,0,0,0],
["2026-12-07",43949,0,0,0,0],
["2026-12-08",43949,0,0,0,0],
["2026-12-09",43943,0,0,0,0],
["2026-12-10",43247,0,0,0,0],
["2026-12-11",43744,0,0,0,0],
["2026-12-12",43744,0,0,0,0],
["2026-12-13",43744,0,0,0,0],
["2026-12-14",48211,8500000,0,0,0],
["2026-12-15",47756,0,0,0,0],
["2026-12-16",48078,0,0,0,0],
["2026-12-17",49246,0,0,0,0]

];

// ─────────────────────────────────────────────
// WEB APP — botón "Actualizar Todo" para el celular
// ─────────────────────────────────────────────
// El menú "📊 Inversiones" no existe en la app de Google Sheets para
// celular (solo en la versión de escritorio del navegador) — por eso
// "Actualizar Todo" era imposible de correr a demanda desde el celu.
// Esto expone ese mismo botón como una página web mínima: implementar
// este script como "Aplicación web" (Extensiones → Apps Script →
// Implementar → Nueva implementación → Aplicación web — Ejecutar como:
// Yo / Acceso: Solo yo) da una URL que, guardada como acceso directo en
// la pantalla de inicio, se abre y se comporta como una app con un botón.
// v3.42: ultimaNota (la nota de A1 en Radar) se metía directo en el HTML
// de doGet() sin escapar — en la práctica la escribe el propio script
// (timestamps, mensajes de error), pero un mensaje de error puede
// arrastrar texto crudo de la API de IOL y nada obliga a que ese texto
// no tenga "<"/">"/etc. Esto corta cualquier HTML/script que se cuele ahí.
function _escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function doGet(e) {
  let ultimaNota = '';
  try {
    const radar = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Radar');
    if (radar) ultimaNota = radar.getRange('A1').getNote() || '';
  } catch(err) {}

  // v3.34: link directo a la planilla — así, después de loguearse y
  // actualizar desde el celu, se puede pasar a ver los datos frescos sin
  // salir de esta misma página a buscarla a mano.
  let urlSheet = '';
  try {
    urlSheet = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  } catch(err) {}

  // v3.32: estado del token al cargar la página — así se ve de entrada
  // si hace falta loguearse antes de tocar "Actualizar Todo", en vez de
  // enterarse recién después de tocarlo y que falle.
  const props       = PropertiesService.getUserProperties();
  const tokenExpira = parseInt(props.getProperty('iol_token_expira') || '0');
  const tokenValido = Date.now() < tokenExpira;
  const minutosRestantes = tokenValido ? Math.ceil((tokenExpira - Date.now()) / 60000) : 0;

  const html = `<!DOCTYPE html><html><head><base target="_top">
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Roboto, Arial, sans-serif; background:#0f1115; color:#e8e8e8;
         margin:0; padding:20px; max-width:420px; margin-left:auto; margin-right:auto; }
  h1 { font-size:19px; margin:24px 0; text-align:center; }
  button { background:#1a73e8; color:white; border:none; border-radius:14px; padding:18px 32px;
           font-size:17px; font-weight:600; width:100%; cursor:pointer; }
  button:disabled { background:#3a3d44; }
  input { width:100%; padding:13px; border-radius:10px; border:1px solid #3a3d44;
          background:#1a1d24; color:#e8e8e8; font-size:15px; margin-bottom:10px; }
  #resultado { margin-top:20px; font-size:14px; white-space:pre-wrap; background:#1a1d24;
               border-radius:12px; padding:14px; width:100%; display:none; }
  #ultima { margin-top:16px; font-size:12px; color:#9aa0a6; white-space:pre-wrap; text-align:center; }
  .abrir-sheet { display:block; text-align:center; margin-top:18px; padding:14px; border-radius:14px;
                 border:1px solid #3a3d44; color:#8ab4f8; text-decoration:none; font-size:15px; font-weight:600; }
  .card { background:#1a1d24; border-radius:14px; padding:16px; margin-bottom:16px; }
  .estado { font-size:13px; margin-bottom:14px; text-align:center; }
  .ok { color:#5ec98f; } .warn { color:#f2a94e; }
  .login-res { font-size:13px; margin-top:8px; text-align:center; white-space:pre-wrap; }
</style></head><body>
  <h1>📊 Monitor de Inversiones</h1>

  <div class="card">
    <div id="estadoToken" class="estado ${tokenValido ? 'ok' : 'warn'}">
      ${tokenValido ? '🔓 Sesión IOL activa (~' + minutosRestantes + ' min)' : '🔒 Sesión IOL vencida — iniciá sesión'}
    </div>
    <input type="email" id="usuario" placeholder="Email de IOL" autocomplete="username">
    <input type="password" id="password" placeholder="Contraseña de IOL" autocomplete="current-password">
    <button id="btnLogin" onclick="login()">🔐 Iniciar sesión IOL</button>
    <div id="loginRes" class="login-res"></div>
  </div>

  <button id="btn" onclick="actualizar()">🔄 Actualizar Todo</button>
  <div id="resultado"></div>
  <div id="ultima">${ultimaNota ? 'Última corrida:\n' + _escapeHtml(ultimaNota) : ''}</div>
  ${urlSheet ? `<a class="abrir-sheet" href="${urlSheet}" target="_blank">📄 Abrir planilla completa →</a>` : ''}
  <script>
    function login() {
      const btn  = document.getElementById('btnLogin');
      const res  = document.getElementById('loginRes');
      const usuario  = document.getElementById('usuario').value.trim();
      const password = document.getElementById('password').value;
      if (!usuario || !password) { res.textContent = 'Completá usuario y contraseña.'; return; }
      btn.disabled = true;
      btn.textContent = '⏳ Conectando...';
      res.textContent = '';
      google.script.run
        .withSuccessHandler(function() {
          btn.disabled = false;
          btn.textContent = '🔐 Iniciar sesión IOL';
          res.textContent = '✅ Sesión iniciada (válida ~30 min)';
          document.getElementById('password').value = '';
          document.getElementById('estadoToken').textContent = '🔓 Sesión IOL activa (~30 min)';
          document.getElementById('estadoToken').className = 'estado ok';
        })
        .withFailureHandler(function(err) {
          btn.disabled = false;
          btn.textContent = '🔐 Iniciar sesión IOL';
          res.textContent = '❌ ' + (err && err.message ? err.message : 'Error desconocido — reintentá.');
        })
        .loginIOL(usuario, password);
    }

    function actualizar() {
      const btn = document.getElementById('btn');
      const res = document.getElementById('resultado');
      btn.disabled = true;
      btn.textContent = '⏳ Actualizando...';
      res.style.display = 'block';
      res.textContent = 'Esto puede tardar unos segundos...';
      google.script.run
        .withSuccessHandler(function(r) {
          btn.disabled = false;
          btn.textContent = '🔄 Actualizar Todo';
          res.textContent = r.error
            ? '❌ Error: ' + r.error
            : '✅ Listo\\nMovimientos nuevos: ' + r.nuevos + '\\n' + r.saldoInfo;
        })
        .withFailureHandler(function(err) {
          btn.disabled = false;
          btn.textContent = '🔄 Actualizar Todo';
          res.textContent = '❌ Error: ' + (err && err.message ? err.message : 'Error desconocido — reintentá.');
        })
        .webActualizar();
    }
  </script>
</body></html>`;

  return HtmlService.createHtmlOutput(html)
    .setTitle('Monitor de Inversiones')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// Server-side: lo que efectivamente corre cuando se toca el botón.
// Reusa actualizarTodoSilencioso() (ya sin UI, la misma que usa el
// trigger diario) — un Web App tampoco tiene UI disponible.
function webActualizar() {
  return actualizarTodoSilencioso();
}

// Server-side: login IOL desde el formulario web (v3.32) — mismo pedido
// de token que hace _getTokenIOL() por popup, pero sin depender de
// SpreadsheetApp.getUi() (que no existe en un Web App). La contraseña
// llega como parámetro de esta llamada y no se guarda en ningún lado —
// mismo criterio que el login por popup, "usar y tirar".
function loginIOL(usuario, password) {
  _solicitarTokenIOL(usuario, password);
  return true;
}

// ─────────────────────────────────────────────
// PROGRAMAR / QUITAR ACTUALIZACIÓN AUTOMÁTICA DIARIA
// ─────────────────────────────────────────────
function instalarTriggerDiario() {
  const ui = SpreadsheetApp.getUi();

  const respHora = ui.prompt(
    '⏰ Programar Actualización Diaria',
    'Hora aproximada (0-23, hora de la planilla). Los triggers de Apps ' +
    'Script no son exactos al minuto — disparan en algún momento dentro ' +
    'de esa hora. Ej: 11 para "alrededor de las 11am".',
    ui.ButtonSet.OK_CANCEL
  );
  if (respHora.getSelectedButton() !== ui.Button.OK) return;
  const hora = parseInt(respHora.getResponseText().trim(), 10);
  if (isNaN(hora) || hora < 0 || hora > 23) {
    ui.alert('Hora inválida. Tiene que ser un número entre 0 y 23.');
    return;
  }

  const respMin = ui.prompt(
    '⏰ Programar Actualización Diaria',
    'Minuto aproximado dentro de esa hora (0-59). Ej: 30 para "y media".',
    ui.ButtonSet.OK_CANCEL
  );
  if (respMin.getSelectedButton() !== ui.Button.OK) return;
  const minuto = parseInt(respMin.getResponseText().trim(), 10);
  if (isNaN(minuto) || minuto < 0 || minuto > 59) {
    ui.alert('Minuto inválido. Tiene que ser un número entre 0 y 59.');
    return;
  }

  // Borra cualquier trigger previo de esta función para no duplicar si
  // se corre "instalar" más de una vez.
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === 'actualizarTodoProgramado') {
      ScriptApp.deleteTrigger(t);
    }
  });

  ScriptApp.newTrigger('actualizarTodoProgramado')
    .timeBased()
    .everyDays(1)
    .atHour(hora)
    .nearMinute(minuto)
    .create();

  ui.alert(
    `✅ Actualización automática programada.\n\n` +
    `Va a correr todos los días cerca de las ${hora}:${String(minuto).padStart(2,'0')} ` +
    `(hora de la planilla), pero se salta sábados y domingos.\n\n` +
    `No hace falta tener la planilla ni el celular abiertos — corre en los ` +
    `servidores de Google. Podés ver la última corrida pasando el mouse por ` +
    `la celda A1 de la hoja Radar.\n\n` +
    `Para desactivarla: "⏰ Quitar Actualización Diaria" en este mismo menú.`
  );
}

function desinstalarTriggerDiario() {
  const ui = SpreadsheetApp.getUi();
  let borrados = 0;
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === 'actualizarTodoProgramado') {
      ScriptApp.deleteTrigger(t);
      borrados++;
    }
  });
  ui.alert(borrados > 0
    ? `✅ Actualización automática desactivada (${borrados} trigger(s) eliminado(s)).`
    : 'No había ninguna actualización automática programada.');
}

// ─────────────────────────────────────────────
// NOMBRES DE HOJAS — HELPERS
// ─────────────────────────────────────────────
function _getSheet(nombre) {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(nombre);
  if (sheet) return sheet;
  
  // Crear hoja nueva y limpiar cualquier formato heredado
  const nueva = ss.insertSheet(nombre);
  try {
    nueva.setFrozenRows(0);
    nueva.setFrozenColumns(0);
  } catch(e) {}
  return nueva;
}

function _setHeaders(nombreHoja, headers) {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(nombreHoja);
  if (!sheet) return;
  
  sheet.getRange(1, 1, 1, headers.length)
    .setValues([headers])
    .setBackground('#1a73e8')
    .setFontColor('white')
    .setFontWeight('bold')
    .setHorizontalAlignment('center');
}

// ─────────────────────────────────────────────
// HELPERS DE DATOS
// ─────────────────────────────────────────────
function _num(val) {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'number') return val;
  const s = String(val).trim();
  if (!s || s === '000') return 0;
  return parseFloat(s.replace(/\./g, '').replace(',', '.')) || 0;
}

// Renta Fija cotiza como % del nominal (no como precio absoluto) — hay
// que tratarla distinto en varios lugares del script. Normaliza mayúsc./
// minúsc. y espacios para no depender de que "Tipo" en Equivalencias
// esté tipeado exactamente igual en todas partes (' On', 'bono', etc.
// no deberían romper esto).
function _esRF(tipoActivo) {
  const t = String(tipoActivo || '').trim().toLowerCase();
  return t === 'on' || t === 'bono';
}

// v3.50: GOOGLEFINANCE histórico puede fallar sin motivo aparente en una
// fecha puntual (confirmado: fechas hábiles de semana, sin nada raro,
// quedaban en blanco incluso después de bajar la cantidad de pedidos
// simultáneos en v3.49 — parece ser una falla transitoria del lado de
// Google, no un problema con la fecha en sí). Como red de seguridad
// adicional, si falla la fecha exacta se reintenta con el día siguiente
// y el día anterior antes de rendirse — generalmente alcanza para que
// la celda no quede vacía.
function _formulaSPYHistorico(celdaFecha) {
  return `IFERROR(INDEX(GOOGLEFINANCE("SPY";"price";${celdaFecha});2;2);` +
         `IFERROR(INDEX(GOOGLEFINANCE("SPY";"price";${celdaFecha}+1);2;2);` +
         `IFERROR(INDEX(GOOGLEFINANCE("SPY";"price";${celdaFecha}-1);2;2);"")))`;
}

function _fmtFecha(val) {
  if (!val) return '';
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s      = String(val).trim();
  const partes = s.split('/');
  if (partes.length === 3) {
    let y = partes[2];
    if (y.length === 2) y = '20' + y;
    return `${y}-${partes[1].padStart(2,'0')}-${partes[0].padStart(2,'0')}`;
  }
  return s;
}

function _cargarCCL() {
  const ss  = SpreadsheetApp.getActiveSpreadsheet();
  const sh  = ss.getSheetByName(HOJAS.CCL);
  if (!sh) return {};
  const map = {};
  sh.getDataRange().getValues().slice(1).forEach(fila => {
    if (!fila[0] || !fila[1]) return;
    const f = _fmtFecha(fila[0]);
    const v = _num(fila[1]);
    if (f && v > 0) map[f] = v;
  });
  return map;
}

function _getCCL(fechaStr, cclMap) {
  if (cclMap[fechaStr]) return cclMap[fechaStr];
  const fechas = Object.keys(cclMap).sort();
  let mejor = 0;
  for (const d of fechas) {
    if (d <= fechaStr) mejor = cclMap[d];
    else break;
  }
  return mejor;
}

function _cargarEquivalencias() {
  const ss  = SpreadsheetApp.getActiveSpreadsheet();
  const sh  = ss.getSheetByName(HOJAS.EQUIVALENCIAS);
  if (!sh) return {};
  const map = {};
  sh.getDataRange().getValues().slice(1).forEach(fila => {
    const iol = String(fila[0] || '').trim();
    if (!iol) return;
    map[iol] = {
      tickerBase: String(fila[1] || '').trim(),
      tickerNYSE: String(fila[2] || '').trim(),
      nombre:     String(fila[3] || '').trim(),
      moneda:     String(fila[4] || '').trim(),
      clase:      String(fila[5] || '').trim(),
      tipo:       String(fila[6] || '').trim(),
      emisorON:   String(fila[7] || '').trim(),
      exchange:   String(fila[8] || '').trim(),
    };
  });
  return map;
}

function _cargarRatios() {
  const ss  = SpreadsheetApp.getActiveSpreadsheet();
  const sh  = ss.getSheetByName(HOJAS.RATIOS);
  if (!sh) return {};
  const map = {};
  sh.getDataRange().getValues().slice(1).forEach(fila => {
    const t = String(fila[0] || '').trim();
    if (!t) return;
    map[t] = {
      num: parseFloat(fila[1]) || 1,
      den: parseFloat(fila[2]) || 1,
    };
  });
  return map;
}

function _cargarTickerUSD() {
  const ss  = SpreadsheetApp.getActiveSpreadsheet();
  const sh  = ss.getSheetByName(HOJAS.EQUIVALENCIAS);
  if (!sh) return {};
  const map = {};
  sh.getDataRange().getValues().slice(1).forEach(fila => {
    const tickerIOL  = String(fila[0] || '').trim();
    const tickerBase = String(fila[1] || '').trim();
    const moneda     = String(fila[4] || '').trim();
    if (!tickerIOL || !tickerBase) return;
    if (moneda === 'USD') map[tickerBase] = tickerIOL;
  });
  return map;
}

function _parseTipo(str) {
  if (!str) return { tipo: null, ticker: null };
  str = str.trim();
  const patrones = [
    [/^Compra\((.+)\)$/,                           'COMPRA'],
    [/^Venta\((.+)\)$/,                            'VENTA'],
    [/^Pago de Renta\((.+?)(?:\s+US\$)?\)$/,       'RENTA'],
    [/^Pago de Dividendos\((.+?)(?:\s+US\$)?\)$/,  'DIVIDENDO'],
    [/^Rescate FCI\((.+)\)$/,                      'RESCATE_FCI'],
    [/^Suscripci[oó]n FCI\((.+)\)$/,               'SUSCRIPCION_FCI'],
    [/^Transferencia de Titulos IN - \((.+)\)$/,   'TRANSF_IN'],
    [/^Transferencia de Titulos OUT - \((.+)\)$/,  'TRANSF_OUT'],
    [/^Pago de Amortización\((.+)\)$/,             'AMORTIZACION'],
    [/[Dd]ep[oó]sito de Fondos/,                   'DEPOSITO',   null],
    [/[Dd][eé]bito\s*-\s*Producto/,                'DEBITO',     null],
    [/^[Cc]r[eé]dito$/,                            'CREDITO',    null],
    [/[Ee]xtracci[oó]n/,                           'EXTRACCION', null],
  ];
  for (const p of patrones) {
    const match = str.match(p[0]);
    if (match) {
      const tickerRaw = p.length > 2 ? p[2] : (match[1] || null);
      const ticker    = tickerRaw != null
        ? tickerRaw.replace(/\s+US\$$/, '').trim()
        : null;
      return { tipo: p[1], ticker };
    }
  }
  return { tipo: 'OTRO', ticker: null };
}

// ─────────────────────────────────────────────
// DETECCIÓN DE SPLITS — a partir de acreditaciones de títulos sin
// contrapartida en efectivo (misma señal que calcularPosiciones() ya usa
// para sumar cantidad sin tocar costo: "Pago de Dividendos" con cantidad
// > 0 y monto ≈ 0). Se arma, por ticker, la cantidad tenida en cada
// momento y se detecta el ratio de cada acreditación así.
// ─────────────────────────────────────────────
function _calcularSplitsPorTicker(movs) {
  const porTicker = {};
  movs.forEach(m => {
    if (!m.tickerBase) return;
    if (!porTicker[m.tickerBase]) porTicker[m.tickerBase] = [];
    porTicker[m.tickerBase].push(m);
  });

  const splitsPorTicker = {}; // tickerBase -> [{ fecha, ratio }] ordenados por fecha

  Object.entries(porTicker).forEach(([ticker, lista]) => {
    lista.sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0);

    let cantidadAcumulada = 0;
    const splits = [];

    lista.forEach(m => {
      const cantAbs = Math.abs(m.cantidad || 0);
      const montoAbs = Math.abs(m.montoUSD || 0);

      if (['COMPRA', 'SUSCRIPCION_FCI'].includes(m.tipo)) {
        cantidadAcumulada += cantAbs;

      } else if (m.tipo === 'TRANSF_IN') {
        // Una "Transferencia de Titulos IN" sin valor en efectivo, sobre
        // una posición que ya existía, casi siempre es un ajuste de ratio
        // de CEDEAR (splits en el subyacente que IOL resuelve así, no como
        // "Pago de Dividendos") — típico en CEDEARs de ratio muy alto como
        // BKNG. Si viene con monto real, es una transferencia de custodia
        // genuina y se trata como una compra más (como antes).
        if (cantAbs > 0 && montoAbs < 0.01 && cantidadAcumulada > 0) {
          splits.push({ fecha: m.fecha, ratio: (cantidadAcumulada + cantAbs) / cantidadAcumulada });
        }
        cantidadAcumulada += cantAbs;

      } else if (['VENTA', 'RESCATE_FCI', 'TRANSF_OUT'].includes(m.tipo)) {
        cantidadAcumulada -= cantAbs;

      } else if (['RENTA', 'DIVIDENDO'].includes(m.tipo) && cantAbs > 0 && montoAbs < 0.01) {
        // Acreditación de títulos sin valor en efectivo → split / canje de ratio
        if (cantidadAcumulada > 0) {
          splits.push({ fecha: m.fecha, ratio: (cantidadAcumulada + cantAbs) / cantidadAcumulada });
        }
        cantidadAcumulada += cantAbs;

      } else if (m.tipo === 'AMORTIZACION') {
        if (m.cantidad > 0) cantidadAcumulada += cantAbs;
        else if (m.cantidad < 0) cantidadAcumulada = 0;
      }
    });

    if (splits.length > 0) splitsPorTicker[ticker] = splits;
  });

  return splitsPorTicker;
}

// Producto de los ratios de todos los splits ocurridos DESPUÉS de fechaDesde
// — para llevar un precio histórico "pre-split" a equivalente actual.
function _factorSplitDesde(splitsPorTicker, tickerBase, fechaDesde) {
  const splits = splitsPorTicker[tickerBase];
  if (!splits) return 1;
  return splits.reduce((acc, s) => s.fecha > fechaDesde ? acc * s.ratio : acc, 1);
}

// ─────────────────────────────────────────────
// PROCESAR MOVIMIENTOS
// ─────────────────────────────────────────────
function procesarMovimientos() {
  const ss       = SpreadsheetApp.getActiveSpreadsheet();
  const sheetMov = ss.getSheetByName(HOJAS.MOVIMIENTOS);
  if (!sheetMov) throw new Error('No existe la hoja "Movimientos".');

  const raw = sheetMov.getDataRange().getValues();
  if (raw.length < 2) throw new Error('La hoja "Movimientos" está vacía.');

  // Detectar fila de headers
let hFila = 0;
for (let i = 0; i < Math.min(raw.length, 10); i++) {
  const filaStr = raw[i].map(c => String(c)).join('|');
  if (filaStr.includes('Nro') && filaStr.includes('Tipo Mov')) {
    hFila = i;
    break;
  }
}

  const headers = raw[hFila].map(h => String(h).trim());
  const col = (prefijo) => headers.findIndex(h => h.startsWith(prefijo));
  const C = {
    nroMov:   col('Nro. de Mov'),
    tipo:     col('Tipo Mov'),
    concert:  col('Concert'),
    estado:   col('Est'),
    cantidad: col('Cant'),
    precio:   col('Precio'),
    comis:    col('Comis'),
    ivaCom:   col('Iva Com'),
    otrosImp: col('Otros Imp'),
    monto:    col('Monto'),
    cuenta:   col('Tipo Cuenta'),
  };

  const mepMap = _cargarCCL(); // sigue usando la misma hoja CCL, ahora con valores MEP
  const eqMap  = _cargarEquivalencias();

  // Agrupar por Nro. de Mov para deduplicar
  const porNroMov = {};
  raw.slice(hFila + 1).forEach(fila => {
    const nro = String(fila[C.nroMov] || '').trim();
    if (!nro || nro === '0') return;
    if (!porNroMov[nro]) porNroMov[nro] = [];
    porNroMov[nro].push(fila);
  });

  const resultado = [];

  Object.values(porNroMov).forEach(grupo => {
    // Cuando IOL parte una operación en más de una fila bajo el mismo
    // Nro. de Mov. (típicamente: importe principal en una fila y una
    // comisión/impuesto en otra, ambas en la misma moneda), NO son
    // duplicados — son partes reales del mismo trade. Elegir solo "la
    // primera que diga Dólares" y descartar el resto perdía la otra
    // parte (a veces el 99% del monto real). La fila "principal" (de la
    // que sale Cant./Precio) es la de mayor cantidad de títulos — o, si
    // empatan, mayor |Monto|.
    //
    // v3.22: sumar TODAS las filas del grupo (como hacía v3.20) resultó
    // ser demasiado agresivo. Con datos reales (MELID en la cuenta de
    // Maki) apareció un segundo patrón: pares de filas con la MISMA
    // cantidad/precio pero Montos de magnitud COMPARABLE (no una
    // comisión chica) — sumarlas duplicaba el costo (Costo Prom. de MELI
    // saltó de USD 14,76 a USD 24,77 vs. los USD 16,16 reales de IOL).
    // Con las 3 planillas reales, la distribución de |fila secundaria| /
    // |fila principal| es limpiamente bimodal: comisiones/impuestos caen
    // en 0-20% (334 casos), filas "duplicadas" caen en 70-100%+ (225
    // casos) — hueco vacío entre 20% y 70%. Se suma solo lo que cae por
    // debajo del corte; lo demás se descarta (se queda con filaMain sola,
    // que es como funcionaba antes de v3.20 y coincidía con IOL).
    const UMBRAL_COMISION = 0.3; // fracción de |monto principal|
    const esUSDFila  = f => String(f[C.cuenta] || '').includes('Dolares') || String(f[C.cuenta] || '').includes('Dólares');
    const filasUSD   = grupo.filter(esUSDFila);
    const candidatas = filasUSD.length > 0 ? filasUSD : grupo;

    let filaMain = candidatas[0];
    candidatas.forEach(f => {
      const cantF    = Math.abs(_num(f[C.cantidad]));
      const cantMain = Math.abs(_num(filaMain[C.cantidad]));
      if (cantF > cantMain) filaMain = f;
      else if (cantF === cantMain && Math.abs(_num(f[C.monto])) > Math.abs(_num(filaMain[C.monto]))) filaMain = f;
    });

    const estado = String(filaMain[C.estado] || '');
    if (!estado.includes('Terminada')) return;

    const tipoRaw   = String(filaMain[C.tipo] || '');
    const { tipo, ticker } = _parseTipo(tipoRaw);

    const fecha     = _fmtFecha(filaMain[C.concert]);
    const cantidad  = _num(filaMain[C.cantidad]);
    const precio    = _num(filaMain[C.precio]);
    const cuentaTxt = String(filaMain[C.cuenta] || '');
    // v3.40: regla general de moneda (reemplaza las excepciones puntuales
    // de GD29/PBA25/BDC24 de v3.21/v3.23/v3.38 — validada contra los datos
    // reales de Maki en la revisión con Opus, v3.38/v3.39). "Tipo Cuenta"
    // ("Dolares"/"Pesos") NO es confiable: hay tickers donde IOL etiqueta
    // la fila "Dolares" y el valor real está en pesos (y viceversa). En su
    // lugar:
    //   - Filas de ingreso (Pago de Renta/Dividendos/Amortización): la
    //     moneda es la del sufijo " US$" crudo de la fila (ej. "Pago de
    //     Renta(GD29 US$)" = USD; "Pago de Renta(PBA25)" sin sufijo =
    //     ARS), sin mirar Tipo Cuenta ni la moneda de Equivalencias — un
    //     mismo ticker puede pagar cupón en pesos (vía agente de pago
    //     local) aunque el título se opere en dólares.
    //   - Filas de operación (Compra/Venta/Suscripción/Rescate FCI/
    //     Transferencias): la moneda es Moneda_Op del ticker en
    //     Equivalencias, sin mirar Tipo Cuenta.
    // Si aparece un caso que no calce, usar "🔍 Diagnóstico: Pagos de
    // Renta/Amortización Implausibles" para confirmarlo antes de tocar esto.
    const esUSDSufijoFila = / US\$\)\s*$/.test(tipoRaw);
    const esFilaIngreso = tipo === 'RENTA' || tipo === 'DIVIDENDO' || tipo === 'AMORTIZACION';
    const eqTicker  = ticker ? (eqMap[ticker] || null) : null;
    const esUSD     = esFilaIngreso
      ? esUSDSufijoFila
      : (eqTicker ? eqTicker.moneda === 'USD' : (cuentaTxt.includes('Dolares') || cuentaTxt.includes('Dólares')));
    const mep       = _getCCL(fecha, mepMap);

    const montoMain  = Math.abs(_num(filaMain[C.monto]));
    const monto = candidatas.reduce((s, f) => {
      if (f === filaMain) return s + _num(f[C.monto]);
      const montoF = _num(f[C.monto]);
      const esComision = montoMain > 0 && Math.abs(montoF) / montoMain <= UMBRAL_COMISION;
      if (!esComision) return s;
      // v3.52: "Derechos de Mercado" (columna "Otros Imp.") IOL SIEMPRE
      // los cobra en pesos, aunque la operación principal sea en USD —
      // el export los pone en una fila aparte con el mismo "Tipo Cuenta"
      // que la operación (que puede decir "Dólares" sin que ese importe
      // lo sea). Una fila secundaria sin Comisión ni IVA propios (solo
      // "Otros Imp.") es ese caso: si la operación es en USD, hay que
      // convertirla por el MEP del día en vez de sumarla cruda.
      // Confirmado con comprobante real (Maki, TLCTD 23/1/2026): $74,82
      // de Derechos de Mercado se sumaban como USD 74,82 en vez de los
      // ~USD 0,05 reales, inflando el costo ~14% y arrastrando el TIR.
      const esOtrosImpPuro = C.comis >= 0 && C.ivaCom >= 0 && C.otrosImp >= 0
        && Math.abs(_num(f[C.comis])) < 0.01
        && Math.abs(_num(f[C.ivaCom])) < 0.01
        && Math.abs(Math.abs(montoF) - Math.abs(_num(f[C.otrosImp]))) < 0.01;
      if (esOtrosImpPuro && esUSD && mep > 0) return s + (montoF / mep);
      return s + montoF;
    }, 0);

    let montoUSD = null;
    if (esUSD) {
      montoUSD = monto;
    } else if (mep > 0) {
      montoUSD = monto / mep;
    }

    let precioUSD = null;
    if (esUSD) {
      precioUSD = precio;
    } else if (mep > 0) {
      precioUSD = precio / mep;
    }

    const eq = ticker ? (eqMap[ticker] || {}) : {};

    resultado.push({
      fecha,
      tipo,
      tickerIOL:  ticker         || '',
      tickerBase: eq.tickerBase  || ticker || '',
      tickerNYSE: eq.tickerNYSE  || '',
      nombre:     eq.nombre      || ticker || tipoRaw,
      clase:      eq.clase       || '',
      tipoActivo: eq.tipo        || '',
      emisorON:   eq.emisorON    || '',
      exchange:   eq.exchange    || '',
      cantidad,
      precioUSD:  precioUSD !== null ? precioUSD : 0,
      montoUSD,
      moneda:     esUSD ? 'USD' : 'ARS',
      mep:        mep || 0,
      montoOriginal: monto,
    });
  });

  // Agregar ingresos/egresos manuales
  const ingresosEgresos = _leerIngresosEgresos();
  ingresosEgresos.forEach(ie => {
    resultado.push({
      fecha:      ie.fecha,
      tipo:       ie.tipo,
      tickerIOL:  '',
      tickerBase: '',
      tickerNYSE: '',
      nombre:     ie.tipo === 'DEPOSITO' ? 'Depósito Manual' : 'Extracción Manual',
      clase:      '',
      tipoActivo: '',
      emisorON:   '',
      exchange:   '',
      cantidad:   0,
      precioUSD:  0,
      montoUSD:   ie.montoUSD,
      moneda:     ie.moneda,
      mep:        _getMEPActual(),
      montoOriginal: ie.montoOriginal,
    });
  });

  // Ordenar por fecha
  resultado.sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0);

  // Ordenar hoja Movimientos por fecha descendente
  const lastRow = sheetMov.getLastRow();
  if (lastRow > 2) {
    sheetMov.getRange(2, 1, lastRow - 1, 14)
      .sort({ column: 4, ascending: false });
  }

  return resultado;
}

// ─────────────────────────────────────────────
// CALCULAR POSICIONES
// ─────────────────────────────────────────────
function calcularPosiciones() {
  const movs         = procesarMovimientos();
  const ratiosMap    = _cargarRatios();
  const advertencias = new Set();
  const posiciones   = {};

  // v3.43: canje BOPREAL conocido — BCRA canjeó 110 nominales de BPO27
  // por 22+22+33+33=110 nominales repartidos en BPOA7/BPOB7/BPOC7/BPOD7
  // el 07/03/2024, las 5 filas con Monto=0 (sin efectivo de por medio).
  // Sin este fix, la baja de BPO27 (AMORTIZACION cantidad<0, monto=0) se
  // leía como una pérdida total del costo invertido, y las altas de las
  // 4 series nuevas (AMORTIZACION cantidad>0, monto=0) quedaban con
  // costo $0 — una "pérdida" y una "ganancia al vender" fantasmas que se
  // cancelarían con el tiempo pero distorsionan Ganancia Realizada año
  // por año y el G/P No Realizado mientras se mantienen. Confirmado
  // contra los datos reales de Maki (única Compra de BPO27 antes del
  // canje, monto=0 en las 5 filas del canje, nominales que cierran
  // exacto 110=110). Se transfiere el costo de BPO27 proporcional a los
  // nominales que recibió cada serie nueva, en vez de realizarlo.
  const CANJE_BOPREAL_FECHA   = '2024-03-07';
  const CANJE_BOPREAL_ORIGEN  = 'BPO27';
  const CANJE_BOPREAL_DESTINO = { BPOA7: 22, BPOB7: 22, BPOC7: 33, BPOD7: 33 };
  const CANJE_BOPREAL_TOTAL   = 110;
  let bopCostoOrigen = 0;
  let bopCantOrigen  = 0;
  movs.forEach(m => {
    if (m.tickerBase !== CANJE_BOPREAL_ORIGEN || m.fecha >= CANJE_BOPREAL_FECHA) return;
    const cantAbsM = Math.abs(m.cantidad);
    if (['COMPRA','TRANSF_IN'].includes(m.tipo)) {
      bopCantOrigen  += cantAbsM;
      bopCostoOrigen += Math.abs(m.montoUSD || 0);
    } else if (['VENTA','TRANSF_OUT'].includes(m.tipo)) {
      const costoVendido = bopCantOrigen > 0 ? (bopCostoOrigen / bopCantOrigen) * cantAbsM : 0;
      bopCantOrigen  -= cantAbsM;
      bopCostoOrigen -= costoVendido;
    }
  });

  movs.forEach(m => {
    const { fecha, tipo, tickerBase, tickerNYSE, nombre, clase, tipoActivo,
            emisorON, exchange, cantidad, montoUSD, moneda } = m;

    if (['DEPOSITO','EXTRACCION','CREDITO','DEBITO','OTRO'].includes(tipo)) return;
    if (tipo === null) return;
    if (!tickerBase) return;

    if (!clase && (tipo === 'COMPRA' || tipo === 'SUSCRIPCION_FCI')) {
      advertencias.add(tickerBase);
    }

    if (!posiciones[tickerBase]) {
      posiciones[tickerBase] = {
        tickerBase, tickerNYSE, nombre, clase, tipoActivo, emisorON, exchange,
        monedaOp:          moneda,
        cantActual:        0,
        costoActual:       0,
        gananciaRealizada: 0,
        ingresos:          0,
        primeraCompra:     null,
        ultimaOp:          fecha,
      };
    }

    const pos      = posiciones[tickerBase];
    pos.ultimaOp   = fecha;
    const montoAbs = Math.abs(montoUSD || 0);
    const cantAbs  = Math.abs(cantidad);

    if (['COMPRA','SUSCRIPCION_FCI','TRANSF_IN'].includes(tipo)) {
      if (!pos.primeraCompra) pos.primeraCompra = fecha;
      pos.cantActual  += cantAbs;
      pos.costoActual += montoAbs;

    } else if (['VENTA','RESCATE_FCI','TRANSF_OUT'].includes(tipo)) {
      const costoPromedio    = pos.cantActual > 0 ? pos.costoActual / pos.cantActual : 0;
      const costoVendido     = costoPromedio * cantAbs;
      pos.gananciaRealizada += montoAbs - costoVendido;
      pos.cantActual        -= cantAbs;
      pos.costoActual       -= costoVendido;
      if (pos.cantActual  < 0.0001) pos.cantActual  = 0;
      if (pos.costoActual < 0)      pos.costoActual = 0;

    } else if (tipo === 'AMORTIZACION') {
      if (tickerBase === CANJE_BOPREAL_ORIGEN && fecha === CANJE_BOPREAL_FECHA &&
          cantidad < 0 && montoAbs === 0) {
        // Baja por canje (ver nota más arriba) — el costo se transfiere
        // a las series nuevas, no se realiza como pérdida.
        pos.cantActual  = 0;
        pos.costoActual = 0;
      } else if (CANJE_BOPREAL_DESTINO[tickerBase] && fecha === CANJE_BOPREAL_FECHA &&
                 cantidad > 0 && montoAbs === 0 && bopCostoOrigen > 0) {
        if (!pos.primeraCompra) pos.primeraCompra = fecha;
        pos.cantActual  += cantAbs;
        pos.costoActual += bopCostoOrigen * (CANJE_BOPREAL_DESTINO[tickerBase] / CANJE_BOPREAL_TOTAL);
      } else if (cantidad < 0) {
        const costoPromedio    = pos.cantActual > 0 ? pos.costoActual / pos.cantActual : 0;
        pos.gananciaRealizada += montoAbs - (costoPromedio * pos.cantActual);
        pos.cantActual  = 0;
        pos.costoActual = 0;
      } else if (cantidad > 0) {
        if (!pos.primeraCompra) pos.primeraCompra = fecha;
        pos.cantActual  += cantAbs;
        pos.costoActual += montoAbs;
      } else if (cantidad === 0 && montoAbs > 0) {
        pos.ingresos += montoUSD;
      }

    } else if (['RENTA','DIVIDENDO'].includes(tipo)) {
      if (cantAbs > 0 && montoAbs === 0) {
        pos.cantActual += cantAbs;
      } else if (montoUSD) {
        // v3.43: antes solo se sumaba si montoUSD > 0 — pero casi todo
        // pago de renta/dividendo tiene una fila "hermana" en pesos con
        // un monto NEGATIVO chiquito (ej. "Pago de Dividendos(NVDA)
        // -0,61"), que se repite en prácticamente cada pago de toda la
        // cuenta (retención/gasto que el broker descuenta aparte) — y en
        // algunos casos puntuales (CRCEO, reversas/correcciones) el
        // monto negativo es grande y en dólares directo. Cualquiera de
        // los dos se estaba ignorando en vez de restarse de Ingresos,
        // sobrestimando Ingresos/Ganancia Total en todo el portfolio
        // (confirmado contra datos reales: ~USD 20 en total, la mayor
        // parte de un solo caso de CRCEO en dólares).
        pos.ingresos += montoUSD;
      }
    }
  });

  // Flujos por ticker para TIR individual
  const flujosPorTicker = {};
  movs.forEach(m => {
    const { fecha, tipo, tickerBase, montoUSD, cantidad } = m;
    if (!tickerBase || montoUSD === null) return;
    if (['DEPOSITO','EXTRACCION','CREDITO','DEBITO','OTRO','CAUCION'].includes(tipo)) return;
    if (tipo === null) return;
    if (!flujosPorTicker[tickerBase]) flujosPorTicker[tickerBase] = [];

    if (['COMPRA','SUSCRIPCION_FCI','TRANSF_IN'].includes(tipo)) {
      flujosPorTicker[tickerBase].push({ fecha, monto: -Math.abs(montoUSD) });
    } else if (['VENTA','RESCATE_FCI','TRANSF_OUT'].includes(tipo)) {
      flujosPorTicker[tickerBase].push({ fecha, monto: Math.abs(montoUSD) });
    } else if (['RENTA','DIVIDENDO'].includes(tipo) && montoUSD) {
      // v3.43: mismo fix que en Ingresos arriba — antes exigía
      // montoUSD>0 y además aplicaba Math.abs(), así que un monto
      // negativo (retención/corrección) quedaba afuera del todo en vez
      // de entrar como salida de caja real para el TIR individual.
      flujosPorTicker[tickerBase].push({ fecha, monto: montoUSD });
    } else if (tipo === 'AMORTIZACION') {
      if (cantidad > 0) {
        flujosPorTicker[tickerBase].push({ fecha, monto: Math.abs(montoUSD) });
      } else if (cantidad === 0 && montoUSD) {
        flujosPorTicker[tickerBase].push({ fecha, monto: montoUSD });
      }
    }
  });

  const abiertas = Object.values(posiciones).filter(p => p.cantActual > 0.0001);
  const cerradas = Object.values(posiciones).filter(p => p.cantActual <= 0.0001);

  // Obtener precios desde API IOL
  let preciosIOL = {};
  try {
    preciosIOL = _obtenerPreciosIOL();
  } catch(e) {
    Logger.log('Error obteniendo precios IOL: ' + e.message);
  }

  // Config de ESTA planilla — targets/umbrales pueden variar por persona.
  const config = _cargarConfig();

  _escribirPosiciones(abiertas, ratiosMap, flujosPorTicker, preciosIOL);
  _escribirHistorial(cerradas, flujosPorTicker);
  _escribirDetalleCompras(movs, abiertas, preciosIOL);
  // Flujos_TIR tiene que escribirse ANTES que Portfolio: éste arma sus
  // fórmulas con el rango exacto de filas que Flujos_TIR tiene HOY (ver
  // v3.29), y para eso necesita que la hoja ya esté actualizada.
  _escribirFlujosTIR(movs);
  _escribirPortfolio(abiertas, cerradas, config);
  _escribirRentaFija(abiertas, config);
  _inicializarIngresosEgresos();
  _inicializarConfig();

  if (advertencias.size > 0) {
    const tickers = [...advertencias];

    // Se agregan como filas pendientes en Equivalencias (no se pierden
    // aunque nadie llegue a leer el alert, y quedan visibles cada vez
    // que se abre la hoja).
    try {
      _registrarTickersFaltantes(tickers);
    } catch(e) {
      Logger.log('Error registrando tickers faltantes: ' + e.message);
    }

    // El alert solo funciona si hay UI activa (no en triggers headless).
    try {
      SpreadsheetApp.getUi().alert(
        '⚠️ Tickers sin clasificar en "Equivalencias":\n\n' +
        tickers.join(', ') +
        '\n\nSe agregaron como filas pendientes (⚠️ COMPLETAR, fondo rojo) ' +
        'en la hoja Equivalencias.\nCompletá Ticker_Base, Clase y Tipo, y volvé a ejecutar.'
      );
    } catch(e) {
      Logger.log('Tickers sin clasificar (UI no disponible): ' + tickers.join(', '));
    }
  }
}

// ─────────────────────────────────────────────
// REGISTRAR TICKERS FALTANTES EN EQUIVALENCIAS
// ─────────────────────────────────────────────
function _registrarTickersFaltantes(tickers) {
  if (!tickers || tickers.length === 0) return;

  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(HOJAS.EQUIVALENCIAS);
  if (!sheet) return;

  const existentes = new Set(
    sheet.getDataRange().getValues().slice(1)
      .map(f => String(f[0]).trim()).filter(Boolean)
  );

  const nuevas = tickers.filter(t => t && !existentes.has(t));
  if (nuevas.length === 0) return;

  // Columna J (10) = "Estado", separada de las 9 columnas de datos reales
  // (Ticker_IOL..Exchange_NYSE) para no pisar ningún campo existente.
  if (String(sheet.getRange(1, 10).getValue() || '').trim() !== 'Estado') {
    sheet.getRange(1, 10).setValue('Estado')
      .setBackground('#1a73e8').setFontColor('white').setFontWeight('bold');
  }

  const filas = nuevas.map(t => [
    t, '', '', '', '', '', '', '', '', '⚠️ COMPLETAR'
  ]);

  const startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, filas.length, 10).setValues(filas);
  sheet.getRange(startRow, 1, filas.length, 10).setBackground('#fce8e6');
}

// ─────────────────────────────────────────────
// VER TICKERS PENDIENTES DE CLASIFICAR
// ─────────────────────────────────────────────
function verTickersPendientes() {
  const ui    = SpreadsheetApp.getUi();
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(HOJAS.EQUIVALENCIAS);
  if (!sheet) { ui.alert('No existe la hoja Equivalencias.'); return; }

  const datos = sheet.getDataRange().getValues();
  const pendientes = datos.slice(1)
    .filter(f => String(f[9] || '').includes('COMPLETAR'))
    .map(f => String(f[0]).trim())
    .filter(Boolean);

  if (pendientes.length === 0) {
    ui.alert('✅ No hay tickers pendientes de clasificar en Equivalencias.');
  } else {
    ui.alert(
      `⚠️ Tickers pendientes de clasificar (${pendientes.length}):\n\n` +
      pendientes.join(', ') +
      '\n\nCompletá Ticker_Base, Clase y Tipo en la hoja Equivalencias, ' +
      'y borrá la marca ⚠️ COMPLETAR de la columna J (Estado).'
    );
  }
}

// ─────────────────────────────────────────────
// DIAGNÓSTICO — CLASIFICACIÓN RENTA FIJA
// Busca tickers en Equivalencias donde Clase "suena a" Renta Fija (o
// Tipo "suena a" ON/Bono) pero no matchea exactamente lo que el resto
// del script espera ('Renta Fija' / 'ON' / 'Bono') — esos tickers no se
// tratan como Renta Fija en ningún lado (ni el ×100 de precio, ni la
// exclusión de Reentrada, ni las Alertas RF), aunque a simple vista
// parezcan estar bien clasificados.
// ─────────────────────────────────────────────
function diagnosticarClasificacionRF() {
  const ui    = SpreadsheetApp.getUi();
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(HOJAS.EQUIVALENCIAS);
  if (!sheet) { ui.alert('No existe la hoja "Equivalencias".'); return; }

  const datos = sheet.getDataRange().getValues();
  const sospechosos = [];

  datos.slice(1).forEach((fila, i) => {
    const ticker = String(fila[0] || '').trim();
    if (!ticker) return;
    const clase = String(fila[5] || '');
    const tipo  = String(fila[6] || '');
    const claseNorm = clase.trim().toLowerCase();
    const tipoNorm   = tipo.trim().toLowerCase();

    const claseSueneARentaFija = claseNorm.includes('fija');
    const claseOk = claseNorm === 'renta fija';
    const tipoSueneAON_Bono = tipoNorm.includes('on') || tipoNorm.includes('bono') || tipoNorm.includes('obligaci');
    const tipoOk = tipoNorm === 'on' || tipoNorm === 'bono';

    if ((claseSueneARentaFija && !claseOk) || (claseOk && tipoSueneAON_Bono && !tipoOk)) {
      sospechosos.push(
        `Fila ${i + 2} — ${ticker}: Clase="${clase}" Tipo="${tipo}"` +
        (claseSueneARentaFija && !claseOk ? '  ⚠️ Clase no es exactamente "Renta Fija"' : '') +
        (claseOk && tipoSueneAON_Bono && !tipoOk ? '  ⚠️ Tipo no es exactamente "ON" ni "Bono"' : '')
      );
    }
  });

  if (sospechosos.length === 0) {
    ui.alert('✅ No se encontró ninguna Clase/Tipo de Renta Fija con formato sospechoso en Equivalencias.');
  } else {
    ui.alert(
      `⚠️ ${sospechosos.length} fila(s) en Equivalencias con Clase/Tipo de Renta Fija que no ` +
      `matchea exactamente lo que el script espera ("Renta Fija" / "ON" / "Bono"):\n\n` +
      sospechosos.slice(0, 20).join('\n') +
      (sospechosos.length > 20 ? `\n... y ${sospechosos.length - 20} más.` : '') +
      '\n\nCorregí el texto exacto de esas celdas y volvé a correr "Actualizar Todo".'
    );
  }
}

// ─────────────────────────────────────────────
// DIAGNÓSTICO — TICKER PUNTUAL (todo de una sola vez)
// Pide un ticker por prompt y muestra: sus filas en Equivalencias (más
// cualquier otro ticker que comparta su mismo Ticker_Base, para revelar
// pares ARS/USD mal vinculados), todos sus movimientos en Movimientos
// con cómo se interpreta cada uno (tipo, ticker resuelto, moneda,
// precio/monto), y el cantActual/costoActual/tipoActivo resultante — en
// vez de ir pidiendo datos sueltos de a poco.
// ─────────────────────────────────────────────
function diagnosticarTicker() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.prompt('🔍 Diagnóstico de un ticker', 'Ingresá el ticker (ej. TLCMO):', ui.ButtonSet.OK_CANCEL);
  if (resp.getSelectedButton() !== ui.Button.OK) return;
  const tickerBuscado = resp.getResponseText().trim().toUpperCase();
  if (!tickerBuscado) { ui.alert('No ingresaste ningún ticker.'); return; }

  try {
    const eqMap = _cargarEquivalencias();
    const eqEntrada = eqMap[tickerBuscado] || null;
    const tickerBase = eqEntrada ? (eqEntrada.tickerBase || tickerBuscado) : tickerBuscado;

    // Todas las filas de Equivalencias que resuelven a este mismo Ticker_Base
    const relacionados = Object.entries(eqMap)
      .filter(([iol, e]) => iol === tickerBuscado || (e.tickerBase || iol) === tickerBase)
      .map(([iol, e]) => `  ${iol}: Ticker_Base='${e.tickerBase}' Clase='${e.clase}' Tipo='${e.tipo}' Moneda='${e.moneda}'`)
      .join('\n');

    // Movimientos que resuelven a este Ticker_Base
    const movs = procesarMovimientos();
    const movsTicker = movs.filter(m => m.tickerBase === tickerBase);

    let cantActual = 0, costoActual = 0, ingresos = 0;
    const detalleMovs = movsTicker.map(m => {
      const cantAbs = Math.abs(m.cantidad);
      const montoAbs = Math.abs(m.montoUSD || 0);
      if (['COMPRA','SUSCRIPCION_FCI','TRANSF_IN'].includes(m.tipo)) {
        cantActual += cantAbs; costoActual += montoAbs;
      } else if (['VENTA','RESCATE_FCI','TRANSF_OUT'].includes(m.tipo)) {
        cantActual -= cantAbs; costoActual -= montoAbs;
      } else if (['RENTA','DIVIDENDO'].includes(m.tipo) && montoAbs > 0) {
        ingresos += m.montoUSD || 0;
      }
      return `  ${m.fecha} | ${m.tipo} | cant=${m.cantidad} | precioUSD=${m.precioUSD} | montoUSD=${m.montoUSD} | moneda=${m.moneda} | tipoActivo='${m.tipoActivo}' | clase='${m.clase}'`;
    }).join('\n');

    const precioData = (() => {
      try { return (_obtenerPreciosIOL())[tickerBase] || {}; } catch(e) { return { error: e.message }; }
    })();

    const mensaje =
      `Ticker buscado: ${tickerBuscado} → Ticker_Base resuelto: ${tickerBase}\n\n` +
      `── Equivalencias (todo lo que comparte este Ticker_Base) ──\n${relacionados || '  (nada encontrado)'}\n\n` +
      `── Movimientos (${movsTicker.length}) ──\n${detalleMovs || '  (ninguno)'}\n\n` +
      `── Acumulado ──\ncantActual: ${cantActual} | costoActual: ${costoActual.toFixed(2)} | ingresos: ${ingresos.toFixed(2)}\n\n` +
      `── Precio actual desde API ──\n${JSON.stringify(precioData)}`;

    Logger.log(mensaje);
    ui.alert('🔍 Diagnóstico: ' + tickerBuscado + '\n\n' + mensaje.substring(0, 1500) +
      (mensaje.length > 1500 ? '\n\n(...) ver el resto en Ejecuciones' : ''));
  } catch(e) {
    ui.alert('❌ Error: ' + e.message + '\n' + e.stack);
  }
}

// ─────────────────────────────────────────────
// DIAGNÓSTICO — OPERACIONES PARTIDAS EN VARIAS FILAS
// Muchas operaciones vienen de IOL partidas en más de una fila bajo el
// mismo Nro. de Mov. (típicamente: importe principal en una fila,
// comisión/impuesto en otra, ambas en la misma moneda) — NO son
// duplicados por error, son partes reales del mismo trade, y
// procesarMovimientos() ya las suma automáticamente. Esto es solo
// informativo: lista los grupos con más de una fila para poder
// espiar alguno puntual y confirmar que la relación entre los montos
// tiene sentido (ej. una comisión desproporcionadamente grande sí
// ameritaría revisar el comprobante real de esa operación).
// ─────────────────────────────────────────────
function diagnosticarMovimientosDuplicados() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetMov = ss.getSheetByName(HOJAS.MOVIMIENTOS);
  if (!sheetMov) { ui.alert('No existe la hoja "Movimientos".'); return; }

  const raw = sheetMov.getDataRange().getValues();
  let hFila = 0;
  for (let i = 0; i < Math.min(raw.length, 10); i++) {
    const filaStr = raw[i].map(c => String(c)).join('|');
    if (filaStr.includes('Nro') && filaStr.includes('Tipo Mov')) { hFila = i; break; }
  }
  const headers = raw[hFila].map(h => String(h).trim());
  const col = (prefijo) => headers.findIndex(h => h.startsWith(prefijo));
  const C = { nroMov: col('Nro. de Mov'), tipo: col('Tipo Mov'), monto: col('Monto'), cuenta: col('Tipo Cuenta') };

  const porNroMov = {};
  for (let i = hFila + 1; i < raw.length; i++) {
    const nro = String(raw[i][C.nroMov] || '').trim();
    if (!nro || nro === '0') continue;
    if (!porNroMov[nro]) porNroMov[nro] = [];
    porNroMov[nro].push({ fila: i + 1, tipo: raw[i][C.tipo], monto: _num(raw[i][C.monto]), cuenta: raw[i][C.cuenta] });
  }

  const sospechosos = [];
  Object.entries(porNroMov).forEach(([nro, grupo]) => {
    if (grupo.length < 2) return;
    const montos = grupo.map(g => Math.abs(g.monto));
    const max = Math.max(...montos), min = Math.min(...montos);
    // Diferencia real, no solo redondeo/formato
    if (max - min > Math.max(0.5, max * 0.02)) {
      sospechosos.push(
        `Nro. de Mov. ${nro} (${grupo[0].tipo}):\n` +
        grupo.map(g => `  Fila ${g.fila}: Monto=${g.monto} | ${g.cuenta}`).join('\n')
      );
    }
  });

  if (sospechosos.length === 0) {
    ui.alert('✅ No se encontraron operaciones partidas en varias filas con Montos distintos.');
  } else {
    const mensaje =
      `ℹ️ ${sospechosos.length} Nro. de Mov. con más de una fila y Montos distintos entre sí.\n` +
      `procesarMovimientos() ya las suma automáticamente (no hace falta borrar nada) — esto es ` +
      `solo para espiar algún caso puntual y confirmar que la relación entre los montos tiene ` +
      `sentido (ej. una diferencia MUY grande entre las dos filas ameritaría chequear el ` +
      `comprobante real de esa operación en IOL):\n\n` +
      sospechosos.join('\n\n');
    Logger.log(mensaje);
    ui.alert('🔍 Diagnóstico: Operaciones Partidas en Varias Filas\n\n' + mensaje.substring(0, 1500) +
      (mensaje.length > 1500 ? '\n\n(...) ver el resto en Ejecuciones' : ''));
  }
}

// ─────────────────────────────────────────────
// DIAGNÓSTICO: PAGOS DE RENTA/AMORTIZACIÓN IMPLAUSIBLES
// ─────────────────────────────────────────────
// Ningún bono paga más de un pequeño % de su valor nominal en un solo pago
// de renta. Este diagnóstico existe porque así se encontró el bug real de
// PBA25/BDC24 (v3.23): "Pago de Renta" etiquetado "Dolares" en Movimientos
// pero en realidad en pesos — leído como USD directo daba pagos de
// 9%-32% de la tenencia (imposible), inflando la TIR de Renta Fija a
// niveles absurdos (87% → 103% en dos rondas de bugs distintos). Corre
// esto ANTES de asumir que un TIR raro es un bug de código nuevo: si un
// ticker aparece acá, hay que confirmar el monto real contra IOL (como se
// hizo con PBA25) antes de tocar procesarMovimientos() — no alcanza con
// que "se vea raro en la planilla".
function diagnosticarPagosRentaImplausibles() {
  const ui = SpreadsheetApp.getUi();
  const UMBRAL = 0.05; // 5% de la tenencia nominal en un solo pago

  let movs;
  try {
    movs = procesarMovimientos();
  } catch (e) {
    ui.alert('Error leyendo Movimientos: ' + e.message);
    return;
  }

  const porTicker = {};
  movs.forEach(m => {
    if (m.clase !== 'Renta Fija' || !m.tickerBase) return;
    if (!porTicker[m.tickerBase]) porTicker[m.tickerBase] = [];
    porTicker[m.tickerBase].push(m);
  });

  const flags = [];
  Object.entries(porTicker).forEach(([ticker, lista]) => {
    lista.sort((a, b) => a.fecha < b.fecha ? -1 : 1);
    let holding = 0;
    lista.forEach(m => {
      const cantAbs = Math.abs(m.cantidad || 0);
      if (['COMPRA', 'TRANSF_IN'].includes(m.tipo)) {
        holding += cantAbs;
      } else if (['VENTA', 'TRANSF_OUT'].includes(m.tipo)) {
        holding -= cantAbs;
      } else if (m.tipo === 'AMORTIZACION' && m.cantidad) {
        holding += m.cantidad; // ya viene con signo (negativo = amortiza capital)
        if (holding < 0.0001) holding = 0;
      } else if (['RENTA', 'DIVIDENDO'].includes(m.tipo)) {
        const montoAbs = Math.abs(m.montoUSD || 0);
        if (holding > 0 && montoAbs > 0) {
          const pct = montoAbs / holding;
          if (pct > UMBRAL) {
            flags.push({ ticker, fecha: m.fecha, monto: m.montoUSD, holding, pct, moneda: m.moneda });
          }
        }
      }
    });
  });

  if (flags.length === 0) {
    ui.alert('✅ No se encontraron pagos de renta/dividendo por encima del ' +
      (UMBRAL * 100) + '% de la tenencia nominal en ese momento.');
    return;
  }

  flags.sort((a, b) => b.pct - a.pct);
  const detalle = flags.map(f =>
    `${f.ticker.padEnd(8)} ${f.fecha}  monto=${f.monto.toFixed(2)} ${f.moneda}` +
    `  tenencia=${f.holding.toFixed(1)}  (${(f.pct * 100).toFixed(1)}%)`
  ).join('\n');

  Logger.log(detalle);
  const mensaje =
    `⚠️ ${flags.length} pago(s) de renta/dividendo superan el ${UMBRAL * 100}% de la tenencia ` +
    `nominal en su fecha — un bono real no paga eso de golpe. Antes de tocar el código, confirmá ` +
    `el monto real contra el comprobante de IOL (como se hizo con PBA25 en v3.21/v3.23).\n\n` +
    detalle.substring(0, 1400) + (detalle.length > 1400 ? '\n\n(...) ver el resto en Ejecuciones' : '');
  ui.alert('🔍 Diagnóstico: Pagos de Renta/Amortización Implausibles', mensaje, ui.ButtonSet.OK);
}

// ─────────────────────────────────────────────
// DIAGNÓSTICO: TIR RENTA FIJA (agregado vs. por ticker)
// ─────────────────────────────────────────────
// Para cuando el TIR agregado de Renta Fija en Portfolio no cierra contra
// el rango de TIRs individuales en Posiciones. El agregado NO es un
// promedio de los TIRs individuales — es un solo XIRR sobre la suma de
// TODOS los flujos de RF mezclados — así que puede quedar fuera del
// rango individual sin ser un bug (típicamente: una compra grande y
// reciente todavía no tuvo tiempo de "madurar" y arrastra el promedio
// ponderado hacia abajo). Este diagnóstico muestra los flujos más
// grandes y el detalle de la cuenta para poder distinguir eso de un bug
// real (moneda mal etiquetada, como pasó con GD29/PBA25/BDC24).
function diagnosticarTIRRentaFija() {
  const ui = SpreadsheetApp.getUi();
  let movs;
  try {
    movs = procesarMovimientos();
  } catch (e) {
    ui.alert('Error leyendo Movimientos: ' + e.message);
    return;
  }

  const eqMap = _cargarEquivalencias();
  const flujos = [];
  movs.forEach(m => {
    const ticker = m.tickerBase;
    if (!ticker) return;
    const eq = eqMap[m.tickerIOL] || eqMap[ticker] || {};
    const clase = m.clase || eq.clase || '';
    if (clase !== 'Renta Fija') return;
    const montoUSD = m.montoUSD;
    if (montoUSD === null || montoUSD === undefined) return;

    let flujoDir = 0;
    if (['COMPRA', 'SUSCRIPCION_FCI', 'TRANSF_IN'].includes(m.tipo)) flujoDir = -Math.abs(montoUSD);
    else if (['VENTA', 'RESCATE_FCI', 'TRANSF_OUT'].includes(m.tipo)) flujoDir = Math.abs(montoUSD);
    else if (['RENTA', 'DIVIDENDO'].includes(m.tipo) && montoUSD > 0) flujoDir = Math.abs(montoUSD);
    else if (m.tipo === 'AMORTIZACION' && montoUSD > 0) flujoDir = Math.abs(montoUSD);
    if (flujoDir === 0) return;

    flujos.push({ fecha: m.fecha, monto: flujoDir, ticker, tipo: m.tipo, cuenta: m.moneda });
  });

  if (flujos.length === 0) {
    ui.alert('No hay flujos de Renta Fija en Movimientos.');
    return;
  }

  // Valor actual por ticker RF abierto (mismo dato que usa Flujos_TIR!E,
  // última fila, vía Posiciones!G filtrado por X).
  const posSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJAS.POSICIONES);
  const posData  = posSheet ? posSheet.getDataRange().getValues() : [];
  let valorActualRF = 0;
  const valorActualPorTicker = {};
  for (let i = 1; i < posData.length; i++) {
    const clase = String(posData[i][23] || ''); // col X
    if (clase !== 'Renta Fija') continue;
    const v = parseFloat(posData[i][6]) || 0; // col G — Valor USD
    valorActualRF += v;
    valorActualPorTicker[String(posData[i][0] || '')] = v;
  }

  const hoy = _fmtFecha(new Date());
  const tirAgregado = _xirr(
    flujos.map(f => ({ fecha: f.fecha, monto: f.monto }))
      .concat([{ fecha: hoy, monto: valorActualRF }])
  );

  // v3.27: agrupado POR TICKER, con TODOS sus flujos (no solo los 15 más
  // grandes) — así se ve, para cada uno (abierto o ya cerrado del todo),
  // si tuvo cobros de renta/amortización además de compra/venta. Sin
  // esto, un ticker cerrado con pérdida en el capital pero con cupones
  // cobrados en el medio se veía peor de lo que fue en realidad.
  const porTicker = {};
  flujos.forEach(f => {
    if (!porTicker[f.ticker]) porTicker[f.ticker] = [];
    porTicker[f.ticker].push(f);
  });

  const resumenTickers = Object.entries(porTicker).map(([ticker, fs]) => {
    fs.sort((a, b) => a.fecha < b.fecha ? -1 : 1);
    const valorActual = valorActualPorTicker[ticker];
    const abierta = valorActual !== undefined;
    const flujosParaXirr = abierta
      ? fs.map(f => ({ fecha: f.fecha, monto: f.monto })).concat([{ fecha: hoy, monto: valorActual }])
      : fs.map(f => ({ fecha: f.fecha, monto: f.monto }));
    const tir = _xirr(flujosParaXirr);
    const detalle = fs.map(f =>
      `    ${f.fecha}  ${f.tipo.padEnd(12)} ${f.monto >= 0 ? '+' : ''}${f.monto.toFixed(2)} USD (${f.cuenta})`
    ).join('\n');
    return {
      ticker, abierta, tir,
      linea: `${ticker.padEnd(8)} [${abierta ? 'ABIERTA' : 'cerrada'}]  ` +
        `TIR=${tir !== null ? (tir * 100).toFixed(2) + '%' : 'sin datos'}` +
        (abierta ? `  valor actual=${valorActual.toFixed(2)} USD` : '') +
        `\n${detalle}`,
    };
  });

  // Peor TIR primero — para ver de entrada qué está arrastrando el agregado.
  resumenTickers.sort((a, b) => (a.tir ?? 999) - (b.tir ?? 999));
  const detalleCompleto = resumenTickers.map(t => t.linea).join('\n\n');

  const mensaje =
    `TIR agregado recalculado acá: ${tirAgregado !== null ? (tirAgregado * 100).toFixed(2) + '%' : 'sin datos'} ` +
    `(comparar contra Portfolio → TIR Renta Fija)\n` +
    `Valor actual RF (suma Posiciones): USD ${valorActualRF.toFixed(2)}\n\n` +
    `── Por ticker, todos los flujos, peor TIR primero ──\n${detalleCompleto}`;

  Logger.log(mensaje);
  ui.alert('🔍 Diagnóstico: TIR Renta Fija', mensaje.substring(0, 3800) +
    (mensaje.length > 3800 ? '\n\n(...) ver el resto en Ejecuciones' : ''), ui.ButtonSet.OK);
}

// ─────────────────────────────────────────────
// ESCRIBIR POSICIONES ABIERTAS
// ─────────────────────────────────────────────
function _escribirPosiciones(abiertas, ratiosMap, flujosPorTicker, preciosIOL) {
  const sheet = _getSheet(HOJAS.POSICIONES);
  sheet.clearContents();
  sheet.clearFormats();
  sheet.clearConditionalFormatRules();

  // ── Definición de columnas ────────────────────────────────────────────
  // VISIBLES:
  // A  Ticker
  // B  Cantidad
  // C  Costo Total USD
  // D  Precio Prom USD
  // E  Precio Actual USD    ← desde API IOL (ticker D)
  // F  Precio Actual ARS    ← desde API IOL (ticker ARS)
  // G  Valor Actual USD
  // H  G/P No Real. USD
  // I  G/P %
  // J  G/P Real. USD
  // K  Ingresos USD
  // L  Retorno Total USD
  // M  TIR
  // N  % Portfolio
  // O  % su Clase
  // P  % su Tipo
  // Q  (sin usar desde v3.44 — antes Precio Teórico USD/GOOGLEFINANCE)
  // R  (sin usar desde v3.44 — antes Precio Teórico ARS)
  // S  (sin usar desde v3.44 — antes Prima/Desc % vs. ese teórico)
  // T  Conviene Operar — ARS vs USD del mismo ticker
  //
  // OCULTAS:
  // U  Nombre
  // V  Clase
  // W  Tipo
  // X  Emisor ON
  // Y  Ticker USD IOL
  // Z  Primera Compra
  // AA Ratio CEDEAR

  const hdrs = ['Ticker','Cantidad','Costo Total USD','Precio Prom USD',
           'Precio USD','Precio ARS','Valor USD','G/P No Real. USD',
           'G/P %','G/P Real. USD','Ingresos USD','Retorno Total USD',
           'TIR','% Portfolio','% su Clase','% su Tipo',
           '(sin usar)','(sin usar)','(sin usar)',
           'Conviene Operar','$ Implícito ARS/USD','vs MEP %'];

  _setHeaders(HOJAS.POSICIONES, hdrs);

  // Cols AD (30) y AE (31): quedan visibles a propósito, DESPUÉS del
  // bloque de columnas ocultas (W-AC, ver más abajo) para no correr los
  // índices de columna que usa el resto del código (generarRadar,
  // Renta_Fija, etc.), que siguen apuntando a W=23..AC=29 igual que antes.
  sheet.getRange(1, 30, 1, 2)
    .setValues([['Cantidad IOL (hoy)', '⚠️ Revisar Split/Canje']])
    .setBackground('#1a73e8').setFontColor('white')
    .setFontWeight('bold').setHorizontalAlignment('center');

  if (abiertas.length === 0) return;

  // Ordenar: Renta Variable primero, luego RF; dentro alfabético
  abiertas.sort((a, b) => {
    if (a.clase !== b.clase) return a.clase === 'Renta Variable' ? -1 : 1;
    return a.tickerBase < b.tickerBase ? -1 : 1;
  });

  const tickerUSDMap = _cargarTickerUSD();
  const mep          = _getMEPActual();
  const hoyStr       = _fmtFecha(new Date());

  const baseRows = abiertas.map(pos => {
    const ratio      = ratiosMap[pos.tickerBase];
    const ratioStr   = ratio ? `${ratio.num}:${ratio.den}` : '';
    const tickerUSD  = tickerUSDMap[pos.tickerBase] || '';
    const esRF       = _esRF(pos.tipoActivo);

    // Precio Prom USD: en Renta Fija, costoActual/cantidad da dólares
    // reales por unidad nominal (ej. 0,955) — pero "Precio USD" (la
    // cotización en vivo) viene en % del nominal (ej. 95,5). Sin este
    // ×100 quedaban en escalas distintas, 100 veces una de la otra.
    const precioProm = pos.cantActual > 0
      ? (esRF ? (pos.costoActual / pos.cantActual) * 100 : pos.costoActual / pos.cantActual)
      : 0;

    // Precios desde API IOL
    const precioData = preciosIOL[pos.tickerBase] || {};
    const precioUSD  = precioData.precioUSD || 0;
    const precioARS  = precioData.precioARS || 0;

    // Valor actual USD
    let   valorUSD   = 0;
    if (precioUSD > 0) {
      valorUSD = esRF
        ? pos.cantActual * precioUSD / 100
        : pos.cantActual * precioUSD;
    }

    // G/P no realizada
    const gpNoReal   = valorUSD > 0 ? valorUSD - pos.costoActual : 0;
    const gpPct      = pos.costoActual > 0 && valorUSD > 0
      ? gpNoReal / pos.costoActual : 0;

    // Retorno total
    const retorno    = gpNoReal + pos.gananciaRealizada + pos.ingresos;

    // TIR
    let tir = null;
    const flujos = (flujosPorTicker[pos.tickerBase] || []).slice();
    if (valorUSD > 0 && flujos.length > 0 && flujos.some(f => f.monto < 0)) {
      tir = _xirr([...flujos, { fecha: hoyStr, monto: valorUSD }]);
    }

    // Alerta de split/evento corporativo: compara la cantidad que sale de
    // sumar los movimientos históricos contra la que informa HOY la propia
    // API de IOL. Si no coinciden, algo pasó que Movimientos no capturó
    // (split, canje de CEDEAR por cambio de ratio, etc.) — no se corrige
    // solo, se muestra para que se confirme a mano.
    const cantidadIOL = precioData.cantidadIOL;
    let alertaCantidad = '';
    if (cantidadIOL != null && cantidadIOL > 0 && pos.cantActual > 0) {
      const ratioCant = cantidadIOL / pos.cantActual;
      if (ratioCant > 1.05 || ratioCant < 0.95) {
        alertaCantidad = `⚠️ IOL: ${cantidadIOL.toFixed(2)} vs calculada: ${pos.cantActual.toFixed(2)}` +
          ` (x${ratioCant.toFixed(2)}) — revisar split/canje, no fiar Reentrada`;
      }
    }

    return [
      pos.tickerBase,           // A
      pos.cantActual,           // B
      pos.costoActual,          // C
      precioProm,               // D
      precioUSD || '',          // E
      precioARS || '',          // F
      valorUSD  || '',          // G
      gpNoReal  || '',          // H
      gpPct     || '',          // I
      pos.gananciaRealizada,    // J
      pos.ingresos,             // K
      retorno   || '',          // L
      tir !== null ? tir : '',  // M
      '',                       // N % Portfolio — fórmula
      '',                       // O % Clase    — fórmula
      '',                       // P % Tipo     — fórmula
      '',                       // Q Teórico USD — fórmula GOOGLEFINANCE
      '',                       // R Teórico ARS — fórmula
      '',                       // S Prima/Desc  — fórmula
      '',                       // T Conviene    — fórmula
      '',                       // U $ Implícito — fórmula
      '',                       // V vs MEP %    — fórmula
      pos.nombre,               // W oculta
      pos.clase || '',          // X oculta
      pos.tipoActivo || '',     // Y oculta
      pos.emisorON   || '',     // Z oculta
      tickerUSD,                // AA oculta
      pos.primeraCompra || '',  // AB oculta
      ratioStr,                 // AC oculta
      cantidadIOL != null ? cantidadIOL : '',  // AD visible — Cantidad IOL
      alertaCantidad,                          // AE visible — Alerta split
    ];
  });

  const nRows = baseRows.length;
  sheet.getRange(2, 1, nRows, 31).setValues(baseRows);
  // ── Fórmulas fila por fila ────────────────────────────────────────────
  const fMEP = `INDEX(CCL!B:B;MATCH(MAX(CCL!A:A);CCL!A:A;0))`;

  abiertas.forEach((pos, i) => {
    const r      = i + 2;
    const ratio  = ratiosMap[pos.tickerBase];
    const esRF   = _esRF(pos.tipoActivo);

    // Col N: % Portfolio
    sheet.getRange(r, 14).setFormula(
      `=IFERROR(G${r}/VLOOKUP("TOTAL PORTFOLIO (USD)";Portfolio!A:B;2;0);"")`
    );

    // Col O: % su Clase — clase ahora en col X
    sheet.getRange(r, 15).setFormula(
      `=IFERROR(G${r}/SUMIF(X$2:X$1000;X${r};G$2:G$1000);"")`
    );

    // Col P: % su Tipo — tipo ahora en col Y
    sheet.getRange(r, 16).setFormula(
      `=IFERROR(G${r}/SUMIF(Y$2:Y$1000;Y${r};G$2:G$1000);"")`
    );

// v3.44: se sacó Precio Teórico (cols Q/R, GOOGLEFINANCE) y Prima/Desc
    // vs. ese teórico (col S) — un CEDEAR se arbitra todo el tiempo
    // contra su subyacente, así que esa prima era en la práctica ruido
    // de centavos (spread, timing de GOOGLEFINANCE), no una señal
    // accionable para decidir dónde comprar. Las columnas quedan vacías
    // (no se borran para no correr los índices fijos que usa el resto
    // del código — U/V/X/Y/Z siguen en el mismo lugar). "Conviene
    // Operar" (col T) ahora compara siempre ARS vs USD directo, sin el
    // branch que dependía del teórico.
    if (pos.clase === 'Renta Variable' ||
        (pos.clase === 'Renta Fija' && _esRF(pos.tipoActivo))) {
      // Comparar precio ARS/MEP vs precio USD directo del mismo ticker
      sheet.getRange(r, 20).setFormula(
        `=IFERROR(IF(AND(E${r}<>"";F${r}<>"";${fMEP}<>0);` +
        `IF(F${r}/${fMEP}>E${r}*1,005;` +
          `"🟡 ARS "&TEXT((F${r}/${fMEP}-E${r})/E${r};"0,0%")&" más caro · Comprá USD · Vendé ARS";` +
        `IF(E${r}>F${r}/${fMEP}*1,005;` +
          `"🟡 USD "&TEXT((E${r}-F${r}/${fMEP})/(F${r}/${fMEP});"0,0%")&" más caro · Comprá ARS · Vendé USD";` +
          `"⚪ Sin diferencia entre ARS y USD"` +
        `));"");"")`
      );
    }
  // Col U — Dólar implícito
    sheet.getRange(r, 21).setFormula(`=IFERROR(F${r}/E${r};"")`);
    sheet.getRange(r, 21).setNumberFormat('"ARS" #,##0.00');

// Col V — vs MEP %
    sheet.getRange(r, 22).setFormula(
      `=IFERROR((F${r}/E${r}-VLOOKUP("MEP del día";Portfolio!A:B;2;0))/VLOOKUP("MEP del día";Portfolio!A:B;2;0);"")`
    );
    sheet.getRange(r, 22).setNumberFormat('0,00%');
  }); // ← cierre del abiertas.forEach
  // ── Formatos numéricos ────────────────────────────────────────────────
  sheet.getRange(2, 2,  nRows, 1).setNumberFormat('#,##0.000');       // Cantidad
  sheet.getRange(2, 3,  nRows, 2).setNumberFormat('"USD" #,##0.00');  // Costo, Precio Prom
  sheet.getRange(2, 5,  nRows, 1).setNumberFormat('"USD" #,##0.000'); // Precio USD
  sheet.getRange(2, 6,  nRows, 1).setNumberFormat('"ARS" #,##0.00');  // Precio ARS
  sheet.getRange(2, 7,  nRows, 1).setNumberFormat('"USD" #,##0.00');  // Valor USD
  sheet.getRange(2, 8,  nRows, 1).setNumberFormat('"USD" #,##0.00');  // G/P No Real00
  sheet.getRange(2, 9,  nRows, 1).setNumberFormat('0.00%');           // G/P %
  sheet.getRange(2, 10, nRows, 2).setNumberFormat('"USD" #,##0.00');  // G/P Real, Ingresos
  sheet.getRange(2, 12, nRows, 1).setNumberFormat('"USD" #,##0.00');  // Retorno
  sheet.getRange(2, 13, nRows, 1).setNumberFormat('0.00%');           // TIR
  sheet.getRange(2, 14, nRows, 3).setNumberFormat('0.0%');            // % Portfolio/Clase/Tipo
  sheet.getRange(2, 21, nRows, 1).setNumberFormat('"ARS" #,##0.00'); // $ Implícito
  sheet.getRange(2, 22, nRows, 1).setNumberFormat('0.00%');          // vs MEP %

  // ── Formato condicional ───────────────────────────────────────────────
  const reglas = [];

  // G/P % (col I) y Retorno (col L) y TIR (col M)
  [
    sheet.getRange(2, 9,  nRows, 1),
    sheet.getRange(2, 12, nRows, 1),
    sheet.getRange(2, 13, nRows, 1),
  ].forEach(rng => {
    reglas.push(SpreadsheetApp.newConditionalFormatRule()
      .whenNumberGreaterThan(0)
      .setBackground('#d9ead3').setFontColor('#274e13')
      .setRanges([rng]).build());
    reglas.push(SpreadsheetApp.newConditionalFormatRule()
      .whenNumberLessThan(0)
      .setBackground('#fce8e6').setFontColor('#a61c00')
      .setRanges([rng]).build());
  });

  // Alerta de split/canje (col AE) — resaltar en rojo si hay algo para revisar
  const alertaCantidadRange = sheet.getRange(2, 31, nRows, 1);
  reglas.push(SpreadsheetApp.newConditionalFormatRule()
    .whenTextContains('⚠️')
    .setBackground('#fce8e6').setFontColor('#a61c00')
    .setRanges([alertaCantidadRange]).build());

  sheet.setConditionalFormatRules(reglas);

  sheet.getRange(2, 30, nRows, 1).setNumberFormat('#,##0.000'); // Cantidad IOL
  sheet.setColumnWidth(30, 130);
  sheet.setColumnWidth(31, 420);

  // ── Columnas ocultas (U en adelante) ─────────────────────────────────
  sheet.hideColumns(23, 7); // cols W a AC

  // ── Separador entre RV y RF ───────────────────────────────────────────
  let primerFijaRow = -1;
  abiertas.forEach((pos, i) => {
    if (pos.clase === 'Renta Fija' && primerFijaRow === -1) primerFijaRow = i + 2;
  });
  if (primerFijaRow > 1) {
    sheet.getRange(primerFijaRow, 1, 1, hdrs.length)
      .setBorder(true, false, false, false, false, false,
        '#666666', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  }

  sheet.autoResizeColumns(1, 20);

}

// ─────────────────────────────────────────────
// ESCRIBIR PORTFOLIO
// ─────────────────────────────────────────────
function _escribirPortfolio(abiertas, cerradas, config) {
  config = config || _cargarConfig();
  const sheet = _getSheet(HOJAS.PORTFOLIO);
  const props = PropertiesService.getUserProperties();

  // v3.29: las fórmulas de abajo (XIRR y "Flujos de Capital") apuntaban a
  // rangos fijos de Flujos_TIR — algunas hasta la fila 2000, y las de
  // "Flujos de Capital" hasta la 999 nada más (inconsistente con el resto,
  // y mucho más chico). En cuentas activas Flujos_TIR fácilmente supera
  // esas 999 filas, así que quedaba plata afuera de "Total Depositado" /
  // "Total Retirado" en silencio (sin error, sin aviso — el SUMIF
  // simplemente no veía las filas de más). Ahora el rango se calcula del
  // largo REAL de Flujos_TIR en cada corrida (con margen), para que no
  // vuelva a pasar sin importar cuánto crezca la cuenta con los años.
  const sheetFlujos   = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJAS.FLUJOS_TIR);
  const ultimaFilaFlujos = Math.max((sheetFlujos ? sheetFlujos.getLastRow() : 0) + 200, 2000);
  const rangoFlujos = (col) => `Flujos_TIR!${col}2:${col}${ultimaFilaFlujos}`;

  let saldoUSD = parseFloat(props.getProperty('saldo_usd') || '0') || 0;
  let saldoARS = parseFloat(props.getProperty('saldo_ars') || '0') || 0;

  // Si la API de saldo no funcionó para esta cuenta (pasa en algunas
  // cuentas de IOL — ver "Saldo Manual" en Config), usar lo cargado ahí.
  if (saldoUSD <= 0 && config.saldoManualUSD > 0) saldoUSD = config.saldoManualUSD;
  if (saldoARS <= 0 && config.saldoManualARS > 0) saldoARS = config.saldoManualARS;

  sheet.clearContents();
  sheet.clearFormats();

  const POS  = HOJAS.POSICIONES;
  const fMEP = `INDEX(CCL!B:B;MATCH(MAX(CCL!A:A);CCL!A:A;0))`;

  sheet.getRange('A1:B1').merge()
    .setValue('📊  RESUMEN DEL PORTFOLIO')
    .setFontSize(14).setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setBackground('#1a73e8').setFontColor('white');

  const escribirFila = (fila, label, formula, formato) => {
    sheet.getRange(fila, 1).setValue(label);
    if (formula !== null && formula !== undefined) {
      if (String(formula).startsWith('=')) {
        sheet.getRange(fila, 2).setFormula(formula);
      } else {
        sheet.getRange(fila, 2).setValue(formula);
      }
    }
    if (formato) sheet.getRange(fila, 2).setNumberFormat(formato);
  };

  const escribirTitulo = (fila, titulo) => {
    sheet.getRange(fila, 1, 1, 2).setValue(titulo)
      .setFontWeight('bold').setBackground('#e8f0fe');
  };

  let f = 2;

  // ── Valor y Retorno ───────────────────────────────────────────────────
  // Columnas Posiciones:
  // G = Valor Actual USD
  // H = G/P No Real USD
  // I = G/P %
  // J = G/P Real USD
  // K = Ingresos USD
  // L = Retorno Total USD
  // M = TIR
  // C = Costo Total USD
  // V = Clase (oculta)

  f++; escribirTitulo(f, '  VALOR Y RETORNO');

  f++; escribirFila(f, 'Valor Actual Total (USD)',
    `=IFERROR(SUM(${POS}!G:G);"")`, '"USD" #,##0.00');
  const filaValor = f;

  f++; escribirFila(f, 'Costo Total Invertido (USD)',
    `=IFERROR(SUM(${POS}!C:C);"")`, '"USD" #,##0.00');
  const filaCosto = f;

  f++; escribirFila(f, 'G/P No Realizada (USD)',
    `=IFERROR(SUM(${POS}!H:H);"")`, '"USD" #,##0.00');

  f++; escribirFila(f, 'G/P Realizada (USD)',
    `=IFERROR(SUM(${POS}!J:J);"")`, '"USD" #,##0.00');

  f++; escribirFila(f, 'Ingresos (Div/Renta) (USD)',
    `=IFERROR(SUM(${POS}!K:K);"")`, '"USD" #,##0.00');

  f++; escribirFila(f, 'Retorno Total (USD)',
    `=IFERROR(SUM(${POS}!L:L);"")`, '"USD" #,##0.00');
  sheet.getRange(f, 1, 1, 2).setFontWeight('bold');
  const filaRetorno = f;

  f++; escribirFila(f, 'Retorno Total %',
    `=IFERROR(B${filaRetorno}/B${filaCosto};"")`, '0.00%');

  // ── TIR del Portfolio ─────────────────────────────────────────────────
  f++; f++;
  escribirTitulo(f, '  TIR DEL PORTFOLIO');

  f++; sheet.getRange(f, 1, 1, 2).merge().setValue(
    '→ Calculada en USD usando MEP histórico para convertir depósitos en ARS.'
  ).setFontColor('#666666').setFontStyle('italic').setWrap(true);
  sheet.setRowHeight(f, 40);

  f++; escribirFila(f, 'TIR Anualizada (XIRR)',
    `=IFERROR(XIRR(${rangoFlujos('B')};${rangoFlujos('A')});"Sin datos suficientes")`,
    '0.00%');
  sheet.getRange(f, 1, 1, 2).setFontWeight('bold').setFontSize(13);
  const filaTirPortfolio = f;

  // ── Benchmark ─────────────────────────────────────────────────────────
  // v3.46: money-weighted de verdad — "si depositás mes a mes, un CAGR
  // simple desde el primer depósito no sirve" (feedback directo). Ahora
  // simula, para CADA depósito/extracción real (mismas fechas, mismos
  // montos — ver columnas ocultas H/I/K en Flujos_TIR), haber comprado/
  // vendido S&P 500 (SPY) ese mismo día en vez de operar la cartera, y le
  // calcula el XIRR a esa plata con el mismo método que a la TIR de
  // arriba — mismo criterio, misma ponderación por fecha, directamente
  // comparable.
  f++; f++;
  escribirTitulo(f, '  BENCHMARK (S&P 500, money-weighted igual que tu TIR)');

  f++; sheet.getRange(f, 1, 1, 2).merge().setValue(
    '→ Qué TIR hubieras tenido si cada depósito/extracción real, en vez ' +
    'de entrar a tu cartera, hubiera comprado/vendido S&P 500 ese mismo ' +
    'día. Mismo método y ponderación por fecha que tu TIR de arriba.'
  ).setFontColor('#666666').setFontStyle('italic').setWrap(true);
  sheet.setRowHeight(f, 40);

  // v3.49: si a algún depósito/extracción le faltó la cotización
  // histórica de SPY (Flujos_TIR!H vacía con C≠0), el XIRR de abajo
  // quedaba corrupto en silencio en vez de avisar — ver nota en
  // _escribirFlujosTIR(). Mismo chequeo acá, por las dudas.
  f++; escribirFila(f, 'TIR Anualizada si hubiera sido S&P 500 (XIRR)',
    `=IF(COUNTIFS(${rangoFlujos('C')};"<>0";${rangoFlujos('H')};"")>0;"Sin datos (falta cotización histórica)";` +
    `IFERROR(XIRR(${rangoFlujos('K')};${rangoFlujos('A')});"Sin datos suficientes"))`,
    '0.00%');
  const filaBenchSPY = f;

  f++; sheet.getRange(f, 1).setValue('  → vs. tu TIR Anualizada');
  sheet.getRange(f, 3).setFormula(
    `=IF(OR(ISTEXT(B${filaTirPortfolio});ISTEXT(B${filaBenchSPY}));"⚪";IF(B${filaTirPortfolio}>=B${filaBenchSPY};"✅ Le ganás al S&P 500";"🔴 Te gana el S&P 500"))`
  );
  sheet.getRange(f, 3).setFontWeight('bold');

// ── Distribución ──────────────────────────────────────────────────────
  f++; f++;
  escribirTitulo(f, '  DISTRIBUCIÓN POR CLASE');

  f++; escribirFila(f, 'Renta Variable (USD)',
    `=IFERROR(SUMIF(${POS}!X:X;"Renta Variable";${POS}!G:G);"")`, '"USD" #,##0.00');
  const filaRV = f;

  f++; escribirFila(f, 'Renta Fija (USD)',
    `=IFERROR(SUMIF(${POS}!X:X;"Renta Fija";${POS}!G:G);"")`, '"USD" #,##0.00');
  const filaRF = f;

  f++; escribirFila(f, 'Renta Mixta / FCI (USD)',
    `=IFERROR(SUMIF(${POS}!X:X;"Renta Mixta";${POS}!G:G);"")`, '"USD" #,##0.00');
  const filaRM = f;

  f++; escribirFila(f, '% Renta Variable',
    `=IFERROR(B${filaRV}/B${filaValor};"")`, '0.0%');
  f++; escribirFila(f, '% Renta Fija',
    `=IFERROR(B${filaRF}/B${filaValor};"")`, '0.0%');
  f++; escribirFila(f, '% Renta Mixta / FCI',
    `=IFERROR(B${filaRM}/B${filaValor};"")`, '0.0%');

  // ── TIR por clase ─────────────────────────────────────────────────────
  f++; f++;
  escribirTitulo(f, '  TIR POR CLASE (anualizada en USD)');

  f++; escribirFila(f, 'TIR Renta Variable',
    `=IFERROR(XIRR(${rangoFlujos('D')};${rangoFlujos('A')});"Sin datos")`, '0.00%');
  sheet.getRange(f, 1, 1, 2).setFontWeight('bold');
  const filaTirRV = f;

  f++; escribirFila(f, 'TIR Renta Fija',
    `=IFERROR(XIRR(${rangoFlujos('E')};${rangoFlujos('A')});"Sin datos")`, '0.00%');
  sheet.getRange(f, 1, 1, 2).setFontWeight('bold');
  const filaTirRF = f;

  f++; escribirFila(f, 'TIR Renta Mixta / FCI',
    `=IFERROR(XIRR(${rangoFlujos('F')};${rangoFlujos('A')});"Sin datos")`, '0.00%');
  sheet.getRange(f, 1, 1, 2).setFontWeight('bold');

  // Benchmark RF — viene de la hoja Config de ESTA planilla (o del default
  // si no está configurado), no de un valor fijo en el código.
  f++;
  sheet.getRange(f, 1).setValue('Benchmark RF (objetivo)');
  sheet.getRange(f, 2).setValue(config.tirRFObjetivo).setNumberFormat('0.00%');
  const benchmarkRow = f;

  // Semáforo benchmark — referencia la celda del benchmark en vez de
  // repetir el número (así conviven ambos valores sin desincronizarse).
  sheet.getRange(f, 3).setFormula(
    `=IF(B${filaTirRF}="Sin datos";"⚪";IF(B${filaTirRF}>=B${benchmarkRow};"✅ Supera objetivo";"🔴 Bajo objetivo"))`
  );
  sheet.getRange(f, 3).setFontWeight('bold');

  // ── Posiciones ────────────────────────────────────────────────────────
  f++; f++;
  escribirTitulo(f, '  POSICIONES');

  f++; escribirFila(f, 'Posiciones Abiertas', abiertas.length);
  f++; escribirFila(f, '  → Renta Variable',
    abiertas.filter(p => p.clase === 'Renta Variable').length);
  f++; escribirFila(f, '  → Renta Fija',
    abiertas.filter(p => p.clase === 'Renta Fija').length);
  f++; escribirFila(f, '  → Sin clasificar',
    abiertas.filter(p => !p.clase || p.clase === 'Sin clasificar').length);
  f++; escribirFila(f, 'Posiciones Cerradas (Historial)', cerradas.length);

  // ── Saldo Disponible ──────────────────────────────────────────────────
  f++; f++;
  escribirTitulo(f, '  SALDO DISPONIBLE');

  f++; escribirFila(f, 'Efectivo USD disponible',
    saldoUSD > 0 ? saldoUSD : null, '"USD" #,##0.00');
  const filaEfectivoUSD = f;

  f++; escribirFila(f, 'Efectivo ARS disponible',
    saldoARS > 0 ? saldoARS : null, '"ARS" #,##0.00');
  const filaEfectivoARS = f;

  f++; escribirFila(f, 'Efectivo ARS en USD (MEP)',
    `=IFERROR(B${filaEfectivoARS}/${fMEP};"")`, '"USD" #,##0.00');
  const filaEfectivoARSusd = f;

  f++; escribirFila(f, 'Total Disponible USD',
    `=IFERROR(IFERROR(B${filaEfectivoUSD};0)+IFERROR(B${filaEfectivoARSusd};0);"")`,
    '"USD" #,##0.00');
  sheet.getRange(f, 1, 1, 2).setFontWeight('bold');
  const filaTotalDisponible = f;

  // ── Total General ─────────────────────────────────────────────────────
  f++; f++;
  escribirTitulo(f, '  TOTAL GENERAL');

  f++; escribirFila(f, 'Valor Inversiones (USD)',
    `=IFERROR(B${filaValor};"")`, '"USD" #,##0.00');

  f++; escribirFila(f, 'Efectivo Disponible (USD)',
    `=IFERROR(B${filaTotalDisponible};0)`, '"USD" #,##0.00');

  f++; escribirFila(f, 'TOTAL PORTFOLIO (USD)',
    `=IFERROR(B${filaValor}+IFERROR(B${filaTotalDisponible};0);"")`,
    '"USD" #,##0.00');
  sheet.getRange(f, 1, 1, 2)
    .setFontWeight('bold').setFontSize(13)
    .setBackground('#d9ead3').setFontColor('#274e13');
  const filaTotalPortfolio = f;

  // ── Flujos de Capital ─────────────────────────────────────────────────
  f++; f++;
  escribirTitulo(f, '  FLUJOS DE CAPITAL');

  f++; escribirFila(f, 'Total Depositado (USD)',
    `=IFERROR(ABS(SUMIF(${rangoFlujos('B')};"<0";${rangoFlujos('B')}));"")`,
    '"USD" #,##0.00');
  const filaDepositado = f;

  f++; escribirFila(f, 'Total Retirado (USD)',
    `=IFERROR(SUMIF(${rangoFlujos('B')};">0";${rangoFlujos('B')})-INDEX(${rangoFlujos('B')};COUNTA(${rangoFlujos('B')}));"")`,
    '"USD" #,##0.00');
  const filaRetirado = f;

  f++; escribirFila(f, 'Inversión Neta (USD)',
    `=IFERROR(B${filaDepositado}-B${filaRetirado};"")`,
    '"USD" #,##0.00');
  sheet.getRange(f, 1, 1, 2).setFontWeight('bold');

  f++; escribirFila(f, 'Ganancia Total Absoluta (USD)',
    `=IFERROR(B${filaTotalPortfolio}-B${filaDepositado}+B${filaRetirado};"")`,
    '"USD" #,##0.00');
  sheet.getRange(f, 1, 1, 2)
    .setFontWeight('bold')
    .setBackground('#d9ead3').setFontColor('#274e13');

  // ── MEP actual ────────────────────────────────────────────────────────
  f++; f++;
  escribirTitulo(f, '  REFERENCIA');
  f++; escribirFila(f, 'MEP del día',
    `=${fMEP}`, '"ARS" #,##0.00');

  sheet.setColumnWidth(1, 260);
  sheet.setColumnWidth(2, 180);
}

// ─────────────────────────────────────────────
// ESCRIBIR RENTA FIJA
// ─────────────────────────────────────────────
function _escribirRentaFija(abiertas, config) {
  config = config || _cargarConfig();
  const sheet = _getSheet(HOJAS.RENTA_FIJA);
  sheet.clearContents();
  sheet.clearFormats();
  sheet.clearConditionalFormatRules();

  const hdrs = [
    'Ticker','Nombre','Tipo','Emisor',
    'Cantidad','Costo Total USD','Precio Actual %','Valor Actual USD',
    'TIR','% sobre RF','% sobre Portfolio','⚠️ Concentración ON'
  ];
  _setHeaders(HOJAS.RENTA_FIJA, hdrs);

  const rf = abiertas.filter(p => p.clase === 'Renta Fija');
  if (rf.length === 0) {
    sheet.getRange('A2').setValue('No hay posiciones de Renta Fija.');
    return;
  }

  const orden = { 'ON': 0, 'Bono': 1, 'FCI': 2 };
  rf.sort((a, b) => (orden[a.tipoActivo] ?? 9) - (orden[b.tipoActivo] ?? 9));

  const rows = rf.map(pos => [
    pos.tickerBase,
    pos.nombre,
    pos.tipoActivo,
    pos.emisorON  || '',
    pos.cantActual,
    pos.costoActual,
    '',  // G: precio % nominal (desde API o manual)
    '',  // H: valor actual
    '',  // I: TIR
    '',  // J: % sobre RF
    '',  // K: % sobre portfolio
    '',  // L: alerta concentración
  ]);

  const nRows = rows.length;
  sheet.getRange(2, 1, nRows, hdrs.length).setValues(rows);

  // Intentar poblar precio desde Posiciones (col E = Precio USD)
  const sheetPos = SpreadsheetApp.getActiveSpreadsheet()
    .getSheetByName(HOJAS.POSICIONES);
  if (sheetPos) {
    const datosPos = sheetPos.getDataRange().getValues();
    const mapaPrecios = {};
    datosPos.slice(1).forEach(fila => {
      const ticker = String(fila[0] || '').trim();
      const precio = parseFloat(fila[4]) || 0; // Col E = Precio USD
      if (ticker && precio > 0) mapaPrecios[ticker] = precio;
    });

    rf.forEach((pos, i) => {
      const r      = i + 2;
      const precio = mapaPrecios[pos.tickerBase];
      if (precio) sheet.getRange(r, 7).setValue(precio);
    });
  }

  for (let i = 0; i < nRows; i++) {
    const r = i + 2;

    // Col H: Valor Actual = Cantidad × (Precio% / 100)
    sheet.getRange(r, 8).setFormula(`=IFERROR(E${r}*G${r}/100;"")`);

    // Col I: TIR desde Posiciones
    sheet.getRange(r, 9).setFormula(
      `=IFERROR(VLOOKUP(A${r};${HOJAS.POSICIONES}!A:M;13;0);"")`
    );

    // Col J: % sobre total RF
    sheet.getRange(r, 10).setFormula(
      `=IFERROR(F${r}/SUM(F$2:F$${nRows+1});"")`
    );

    // Col K: % sobre portfolio total
    sheet.getRange(r, 11).setFormula(
      `=IFERROR(F${r}/VLOOKUP("TOTAL PORTFOLIO (USD)";Portfolio!A:B;2;0);"")`
    );

    // Col L: Alerta concentración ONs — umbral desde la hoja Config (por
    // defecto 20%), formateado con coma decimal porque la fórmula queda en
    // locale es-AR.
    const umbralEmisor = String(config.emisorAlerta).replace('.', ',');
    sheet.getRange(r, 12).setFormula(
  `=IFERROR(IF(C${r}="ON";IF(SUMIF(C$2:C$${nRows+1};"ON";F$2:F$${nRows+1})>0;IF(SUMIF(D$2:D$${nRows+1};D${r};F$2:F$${nRows+1})/SUMIF(C$2:C$${nRows+1};"ON";F$2:F$${nRows+1})>${umbralEmisor};"⚠️ "&TEXT(SUMIF(D$2:D$${nRows+1};D${r};F$2:F$${nRows+1})/SUMIF(C$2:C$${nRows+1};"ON";F$2:F$${nRows+1});"0,0%")&" en "&D${r};"✓");"");"");"")`
);
  }

  sheet.getRange(2, 5, nRows, 1).setNumberFormat('#,##0.000');
  sheet.getRange(2, 6, nRows, 1).setNumberFormat('"USD" #,##0.00');
  sheet.getRange(2, 7, nRows, 1).setNumberFormat('0.00"%"');
  sheet.getRange(2, 8, nRows, 1).setNumberFormat('"USD" #,##0.00');
  sheet.getRange(2, 9, nRows, 1).setNumberFormat('0.00%');
  sheet.getRange(2, 10, nRows, 2).setNumberFormat('0.0%');

  const alertRange = sheet.getRange(2, 12, nRows, 1);
  sheet.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextContains('⚠️')
      .setBackground('#fce8e6').setFontColor('#a61c00')
      .setRanges([alertRange]).build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextContains('✓')
      .setBackground('#d9ead3').setFontColor('#274e13')
      .setRanges([alertRange]).build(),
  ]);

  sheet.autoResizeColumns(1, hdrs.length);
}

// ─────────────────────────────────────────────
// ESCRIBIR HISTORIAL
// ─────────────────────────────────────────────
function _escribirHistorial(cerradas, flujosPorTicker) {
  const sheet = _getSheet(HOJAS.HISTORIAL);

// Eliminar la hoja y recrearla para evitar conflictos de formato
const ss    = SpreadsheetApp.getActiveSpreadsheet();
const idx   = sheet.getIndex();
ss.deleteSheet(sheet);
const sheetNueva = ss.insertSheet(HOJAS.HISTORIAL, idx - 1);

  const hdrs = [
    'Ticker','Nombre','Clase','Tipo',
    'G/P Realizada USD','Ingresos USD','Retorno Total USD',
    'Primera Compra','Última Op.','TIR'
  ];
  _setHeaders(HOJAS.HISTORIAL, hdrs);

  if (cerradas.length === 0) {
    sheetNueva.getRange('A2').setValue('No hay posiciones cerradas todavía.');
    return;
  }

  cerradas.sort((a, b) =>
    (b.gananciaRealizada + b.ingresos) - (a.gananciaRealizada + a.ingresos)
  );

  const rows = cerradas.map(pos => [
    pos.tickerBase,
    pos.nombre,
    pos.clase      || '',
    pos.tipoActivo || '',
    pos.gananciaRealizada,
    pos.ingresos,
    pos.gananciaRealizada + pos.ingresos,
    pos.primeraCompra || '',
    pos.ultimaOp      || '',
    '',
  ]);

  const nRows = rows.length;
  sheetNueva.getRange(2, 1, nRows, hdrs.length).setValues(rows);
  sheetNueva.getRange(2, 5, nRows, 3).setNumberFormat('"USD" #,##0.00');

  // TIR por posición cerrada
  cerradas.forEach((pos, i) => {
    const r      = i + 2;
    const flujos = flujosPorTicker[pos.tickerBase] || [];
    if (flujos.length > 0) {
      const tir = _xirr(flujos);
      if (tir !== null) {
        sheetNueva.getRange(r, 10).setValue(tir).setNumberFormat('0.00%');
      }
    }
  });

  // Totales
  const totalRow = nRows + 2;
  sheetNueva.getRange(totalRow, 4).setValue('TOTAL').setFontWeight('bold');
  sheetNueva.getRange(totalRow, 5).setFormula(`=SUM(E2:E${nRows+1})`)
    .setNumberFormat('"USD" #,##0.00').setFontWeight('bold');
  sheetNueva.getRange(totalRow, 6).setFormula(`=SUM(F2:F${nRows+1})`)
    .setNumberFormat('"USD" #,##0.00').setFontWeight('bold');
  sheetNueva.getRange(totalRow, 7).setFormula(`=SUM(G2:G${nRows+1})`)
    .setNumberFormat('"USD" #,##0.00').setFontWeight('bold');

  // Formato condicional Retorno y TIR
  const retRange = sheetNueva.getRange(2, 7, nRows, 1);
  const tirRange = sheetNueva.getRange(2, 10, nRows, 1);
  const reglas   = [];
  [retRange, tirRange].forEach(rng => {
    reglas.push(SpreadsheetApp.newConditionalFormatRule()
      .whenNumberGreaterThan(0)
      .setBackground('#d9ead3').setFontColor('#274e13')
      .setRanges([rng]).build());
    reglas.push(SpreadsheetApp.newConditionalFormatRule()
      .whenNumberLessThan(0)
      .setBackground('#fce8e6').setFontColor('#a61c00')
      .setRanges([rng]).build());
  });
  sheetNueva.setConditionalFormatRules(reglas);
  sheetNueva.autoResizeColumns(1, hdrs.length);
}

// ─────────────────────────────────────────────
// ESCRIBIR DETALLE DE COMPRAS
// Una fila por cada compra individual (no por ticker), con su precio de
// compra vs el precio actual — para ver cómo viene promediando cada lote,
// no solo el promedio agregado que ya muestra Posiciones.
// ─────────────────────────────────────────────
function _escribirDetalleCompras(movs, abiertas, preciosIOL) {
  const sheet = _getSheet(HOJAS.DETALLE_COMPRAS);
  sheet.clearContents();
  sheet.clearFormats();
  sheet.clearConditionalFormatRules();

  const hdrs = [
    'Ticker', 'Tipo', 'Clase', 'Fecha', 'Cantidad', 'Precio Operación (USD)',
    'Precio Actual (USD)', 'Variación %', 'Monto (USD)',
    'Valor Actual (USD)', 'G/P (USD)', 'Nota',
    'SPY precio histórico', 'Flujo con signo (benchmark)', 'Acciones SPY simuladas',
    'Clave benchmark', 'TIR si hubiera sido SPY',
  ];
  _setHeaders(HOJAS.DETALLE_COMPRAS, hdrs);
  sheet.hideColumns(13, 5);

  // Solo tickers con posición abierta hoy — el detalle de algo ya cerrado
  // del todo no ayuda a decidir qué hacer ahora (para eso está Historial).
  const abiertosSet = new Set(abiertas.map(p => p.tickerBase));

  // v3.49: la fila "Ref. S&P 500" y sus columnas ocultas (M-O) piden una
  // cotización histórica a GOOGLEFINANCE por cada Compra/Venta — si se
  // calculan para TODOS los tickers de Renta Variable (como hacía v3.48),
  // la cantidad de pedidos simultáneos se dispara con cuentas de varios
  // años (decenas de tickers × varios lotes cada uno) y GOOGLEFINANCE
  // empieza a fallar en silencio para algunos de ellos — dejando huecos
  // que corrompen el XIRR simulado (confirmado: así salió una "TIR si
  // hubiera sido SPY" de -63% sin sentido, con varias fechas de depósito
  // sin cotización histórica). Ahora el benchmark solo se calcula para
  // los tickers que Radar va a mostrar de verdad — mismo criterio que
  // "Costo de Oportunidad vs. S&P 500" (ver BENCHMARK_RV), acotando la
  // cantidad de pedidos a lo que realmente hace falta.
  const tickersCandidatosBenchmark = new Set();
  abiertas.forEach(pos => {
    if (pos.clase !== 'Renta Variable' || !pos.primeraCompra || !pos.costoActual) return;
    const precioActual = (preciosIOL[pos.tickerBase] || {}).precioUSD || 0;
    if (!precioActual) return;
    const gpPct = (pos.cantActual * precioActual - pos.costoActual) / pos.costoActual;
    if (gpPct > BENCHMARK_RV.UMBRAL_PERDIDA_SOSTENIDA) return;
    const meses = (new Date() - new Date(pos.primeraCompra)) / (1000 * 60 * 60 * 24 * 30.44);
    if (meses < BENCHMARK_RV.MESES_MINIMOS_SOSTENIDA) return;
    tickersCandidatosBenchmark.add(pos.tickerBase);
  });

  // Splits detectados (misma lógica que Reentrada) — para ajustar el
  // precio de cada operación al equivalente post-split, y para no listar
  // la "Transferencia de Titulos IN" que en realidad es un split como si
  // fuera una compra a precio $0.
  const splitsPorTicker = _calcularSplitsPorTicker(movs);
  const fechasSplit = {}; // tickerBase -> Set de fechas de split
  Object.entries(splitsPorTicker).forEach(([ticker, splits]) => {
    fechasSplit[ticker] = new Set(splits.map(s => s.fecha));
  });

  // v3.24: además de las compras, se listan las VENTAS de tickers que
  // siguen en cartera (ventas parciales). Sin esto, una operación como
  // "vendiste una parte de PBR a $X" quedaba invisible salvo que Radar
  // la cruzara sola en Reentrada — no había forma de auditar a mano por
  // qué Radar sugiere reentrar, ni de mirar otros tickers que estén
  // cerca del umbral sin haberlo cruzado todavía.
  const TIPOS_COMPRA = ['COMPRA', 'SUSCRIPCION_FCI', 'TRANSF_IN'];
  const TIPOS_VENTA  = ['VENTA', 'RESCATE_FCI', 'TRANSF_OUT'];

  const filas = [];
  movs.forEach(m => {
    const esCompra = TIPOS_COMPRA.includes(m.tipo);
    const esVenta  = TIPOS_VENTA.includes(m.tipo);
    if (!esCompra && !esVenta) return;
    if (!m.tickerBase || !abiertosSet.has(m.tickerBase)) return;
    if (m.tipo === 'TRANSF_IN' && (fechasSplit[m.tickerBase] || new Set()).has(m.fecha)) return;

    const cantAbs = Math.abs(m.cantidad);
    if (!cantAbs) return;
    const precioOp = m.precioUSD || (Math.abs(m.montoUSD || 0) / cantAbs);
    if (!precioOp) return; // sin precio (ej. transferencia sin costo) no aporta a la comparación

    const factorSplit = _factorSplitDesde(splitsPorTicker, m.tickerBase, m.fecha);
    const precioOpAjustado = precioOp / factorSplit;
    // v3.28: la Cantidad histórica también hay que llevarla a equivalente
    // post-split, igual que el Precio — si no, "Cantidad × Precio" no
    // reconcilia contra Monto (Precio queda dividido por el split pero
    // Cantidad se mostraba sin ajustar), y Valor Actual/G-P quedaban
    // subestimados por el mismo factor (multiplicaban la cantidad VIEJA,
    // de antes del split, por el precio de HOY, que ya es post-split).
    // Reportado con BKNG: Cantidad=10, Precio=0,27, pero Monto=69,33 no
    // cerraba ni cerca de 10×0,27 — factorSplit ajustaba el precio y se
    // olvidaba de la cantidad.
    const cantAjustada = cantAbs * factorSplit;

    const precioData   = preciosIOL[m.tickerBase] || {};
    const precioActual = precioData.precioUSD || 0;
    const esRF          = _esRF(m.tipoActivo);

    // La variación % solo tiene sentido en Renta Variable — en Renta Fija
    // el precio baja por amortización de capital, no por estar "más barato"
    // (mismo motivo por el que Reentrada quedó acotada a Renta Variable).
    // Para una VENTA, esta misma variación % es la señal de Reentrada de
    // esa operación puntual: negativa y grande = el precio actual está
    // bastante debajo de donde vendiste.
    let variacionPct = '';
    if (m.clase === 'Renta Variable' && precioActual > 0 && precioOpAjustado > 0) {
      variacionPct = (precioActual - precioOpAjustado) / precioOpAjustado;
    }

    const montoOp = Math.abs(m.montoUSD || 0);
    let valorActual = '';
    let gp = '';
    if (precioActual > 0) {
      valorActual = esRF ? cantAjustada * precioActual / 100 : cantAjustada * precioActual;
      // Para una venta, "G/P" acá no es la ganancia realizada de esa venta
      // (eso ya está en Historial/Posiciones) — es cuánto valdría hoy la
      // misma cantidad, para comparar contra lo que se cobró al vender.
      gp = esCompra ? valorActual - montoOp : montoOp - valorActual;
    }

    filas.push([
      m.tickerBase,
      esCompra ? 'Compra' : 'Venta',
      m.clase || '',
      m.fecha,
      cantAjustada,
      precioOpAjustado,
      precioActual || '',
      variacionPct,
      montoOp,
      valorActual !== '' ? valorActual : '',
      gp !== '' ? gp : '',
      factorSplit > 1.001 ? `Cantidad y Precio ajustados x${factorSplit.toFixed(2)} por split` : '',
    ]);
  });

  if (filas.length === 0) {
    sheet.getRange('A2').setValue('No hay compras ni ventas para mostrar todavía.');
    return;
  }

  // Ordenar por ticker y, dentro de cada ticker, por fecha ascendente
  filas.sort((a, b) => {
    if (a[0] !== b[0]) return a[0] < b[0] ? -1 : 1;
    return a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : 0;
  });

  // v3.48: a pedido ("quiero datos que me ayuden a tomar decisiones...
  // en todos mis activos hago compras distribuidas") — se agrega, al
  // final del bloque de cada ticker de Renta Variable, una fila de
  // referencia que simula haber comprado/vendido S&P 500 (SPY) en las
  // MISMAS fechas y montos que cada Compra/Venta real de ese ticker (no
  // solo la primera compra — cada lote, para que el costo de
  // oportunidad sea correcto con compras escalonadas en el tiempo).
  const filasFinal = [];
  const bloquesBenchmark = []; // { ticker, filaInicio, filaFinLotes, filaBenchmark } (fila real en la hoja, 1-indexada)
  let idx = 0;
  while (idx < filas.length) {
    const ticker = filas[idx][0];
    const clase  = filas[idx][2];
    const filaInicioSheet = filasFinal.length + 2;
    while (idx < filas.length && filas[idx][0] === ticker) {
      filasFinal.push(filas[idx]);
      idx++;
    }
    const filaFinLotesSheet = filasFinal.length + 1;
    if (clase === 'Renta Variable' && tickersCandidatosBenchmark.has(ticker)) {
      filasFinal.push([ticker, 'Ref. S&P 500', clase, new Date(), '', '', '', '', '', '', '', '']);
      bloquesBenchmark.push({ ticker, filaInicioSheet, filaFinLotesSheet, filaBenchmarkSheet: filasFinal.length + 1 });
    }
  }

  const nRows = filasFinal.length;
  sheet.getRange(2, 1, nRows, 12).setValues(filasFinal);

  sheet.getRange(2, 5, nRows, 1).setNumberFormat('#,##0.000');
  sheet.getRange(2, 6, nRows, 2).setNumberFormat('"USD" #,##0.000');
  sheet.getRange(2, 8, nRows, 1).setNumberFormat('0.00%');
  sheet.getRange(2, 9, nRows, 3).setNumberFormat('"USD" #,##0.00');

  // Columnas ocultas M/N/O: SPY histórico, flujo con signo, acciones SPY
  // simuladas — fila por fila, solo para las filas de Compra/Venta
  // (quedan en blanco en la fila "Ref. S&P 500", que se completa aparte
  // más abajo con el agregado de todo el bloque).
  const formulasM = [], formulasN = [], formulasO = [];
  filasFinal.forEach((f, i) => {
    const r = i + 2;
    const esLoteDeCandidato = (f[1] === 'Compra' || f[1] === 'Venta') && tickersCandidatosBenchmark.has(f[0]);
    if (esLoteDeCandidato) {
      formulasM.push([`=${_formulaSPYHistorico('D' + r)}`]);
      formulasN.push([`=IF(B${r}="Compra";-I${r};IF(B${r}="Venta";I${r};""))`]);
      formulasO.push([`=IF(AND(M${r}<>"";N${r}<>"");-N${r}/M${r};"")`]);
    } else {
      formulasM.push(['']);
      formulasN.push(['']);
      formulasO.push(['']);
    }
  });
  sheet.getRange(2, 13, nRows, 1).setFormulas(formulasM);
  sheet.getRange(2, 14, nRows, 1).setFormulas(formulasN);
  sheet.getRange(2, 15, nRows, 1).setFormulas(formulasO);

  // Fila "Ref. S&P 500" de cada ticker: col N = valor hoy de las
  // acciones SPY simuladas de todo el bloque; col P = clave para que
  // Radar la encuentre con VLOOKUP; col Q = TIR si hubiera sido SPY,
  // con el mismo método (XIRR) que la TIR real de Posiciones.
  // v3.49: si a algún lote le faltó la cotización histórica (col M vacía
  // — puede pasar si GOOGLEFINANCE no tiene ese día, o si está fallando
  // por demasiados pedidos a la vez), el XIRR queda corrupto en
  // silencio con el agujero de ese lote (fue la causa de un benchmark
  // de -63% sin sentido) — ahora se cuenta con COUNTIF y, si falta
  // alguno, se muestra "Sin datos (falta cotización histórica)" en vez
  // de un número poco confiable.
  bloquesBenchmark.forEach(b => {
    const rangoM = `M${b.filaInicioSheet}:M${b.filaFinLotesSheet}`;
    sheet.getRange(b.filaBenchmarkSheet, 14).setFormula(
      `=IFERROR(IF(COUNTIF(${rangoM};"")>0;"";SUM(O${b.filaInicioSheet}:O${b.filaFinLotesSheet})*GOOGLEFINANCE("SPY"));"")`
    );
    sheet.getRange(b.filaBenchmarkSheet, 16).setValue(`${b.ticker}|BENCH`);
    sheet.getRange(b.filaBenchmarkSheet, 17).setFormula(
      `=IF(COUNTIF(${rangoM};"")>0;"Sin datos (falta cotización histórica)";` +
      `IFERROR(XIRR(N${b.filaInicioSheet}:N${b.filaBenchmarkSheet};D${b.filaInicioSheet}:D${b.filaBenchmarkSheet});"Sin datos"))`
    );
  });
  sheet.getRange(2, 17, nRows, 1).setNumberFormat('0.00%');

  const reglas = [];
  [sheet.getRange(2, 8, nRows, 1), sheet.getRange(2, 11, nRows, 1)].forEach(rng => {
    reglas.push(SpreadsheetApp.newConditionalFormatRule()
      .whenNumberGreaterThan(0)
      .setBackground('#d9ead3').setFontColor('#274e13')
      .setRanges([rng]).build());
    reglas.push(SpreadsheetApp.newConditionalFormatRule()
      .whenNumberLessThan(0)
      .setBackground('#fce8e6').setFontColor('#a61c00')
      .setRanges([rng]).build());
  });
  sheet.setConditionalFormatRules(reglas);

  // Separador visual entre tickers distintos
  for (let i = 1; i < filasFinal.length; i++) {
    if (filasFinal[i][0] !== filasFinal[i - 1][0]) {
      sheet.getRange(i + 2, 1, 1, hdrs.length)
        .setBorder(true, false, false, false, false, false,
          '#999999', SpreadsheetApp.BorderStyle.SOLID);
    }
  }

  sheet.autoResizeColumns(1, 12);
}

// ─────────────────────────────────────────────
// ESCRIBIR FLUJOS TIR
// ─────────────────────────────────────────────
function _escribirFlujosTIR(movs) {
  const sheet = _getSheet(HOJAS.FLUJOS_TIR);
  sheet.clearContents();
  sheet.getRange(1, 1, 1, 6).setValues([[
    'Fecha', 'Flujo Total USD',
    'Depósitos/Extracciones',
    'Renta Variable', 'Renta Fija', 'Renta Mixta'
  ]]);
  sheet.getRange(1, 8, 1, 3).setValues([[
    'SPY precio histórico (benchmark)', 'SPY acciones compra/venta (benchmark)',
    'Flujo benchmark SPY (para XIRR)'
  ]]);
  sheet.hideColumns(8, 3);

  // Cargar equivalencias para saber la clase de cada ticker
  const eqMap = _cargarEquivalencias();

  const flujos = [];

  movs.forEach(m => {
    const fecha    = m.fecha;
    const tipo     = m.tipo;
    const ticker   = m.tickerBase;
    const montoUSD = m.montoUSD || 0;

    // Flujo de depósitos/extracciones (col C)
    if (tipo === 'DEPOSITO') {
      flujos.push({ fecha, total: -Math.abs(montoUSD), deposito: -Math.abs(montoUSD), rv: 0, rf: 0, rm: 0 });
      return;
    }
    if (tipo === 'EXTRACCION') {
      flujos.push({ fecha, total: Math.abs(montoUSD), deposito: Math.abs(montoUSD), rv: 0, rf: 0, rm: 0 });
      return;
    }
    // v3.39: "Crédito" (movimiento de cuenta sin ticker) se trataba como
    // un retiro real — pero son casi todos intereses chicos acreditados
    // en la cuenta (quedan como efectivo, ya reflejados en la valuación
    // final, igual que Pago de Renta/Dividendos). Confirmado con un caso
    // concreto: un "Crédito" de USD 448,88 el 18/11 tenía un "Débito" de
    // exactamente el mismo monto al día siguiente (19/11) — un movimiento
    // interno que se revierte solo, no una plata que haya salido de la
    // cuenta. El "Débito" ya caía en 'OTRO' (se excluye más abajo) porque
    // el patrón de DEBITO solo reconoce "Débito - Producto", no un
    // "Débito" pelado — pero el "Crédito" sí se contaba como retiro,
    // metiendo un retiro fantasma que nunca pasó. Ahora "Crédito" se
    // ignora acá, igual que "Débito"/"OTRO" (ver más abajo) — como
    // cualquier otro ingreso que queda como efectivo en la cuenta.
    if (tipo === 'CREDITO') return;

    // Flujos operativos por clase
    if (!ticker || montoUSD === null) return;
    if (['CREDITO','DEBITO','OTRO'].includes(tipo)) return;

    const eq    = eqMap[ticker] || eqMap[m.tickerIOL] || {};
    const clase = m.clase || eq.clase || '';

    let flujoDir = 0;
    if (['COMPRA','SUSCRIPCION_FCI','TRANSF_IN'].includes(tipo)) {
      flujoDir = -Math.abs(montoUSD);
    } else if (['VENTA','RESCATE_FCI','TRANSF_OUT'].includes(tipo)) {
      flujoDir = Math.abs(montoUSD);
    } else if (['RENTA','DIVIDENDO'].includes(tipo) && montoUSD > 0) {
      flujoDir = Math.abs(montoUSD);
    } else if (tipo === 'AMORTIZACION' && montoUSD > 0) {
      flujoDir = Math.abs(montoUSD);
    }

    if (flujoDir === 0) return;

    const rv = clase === 'Renta Variable' ? flujoDir : 0;
    const rf = clase === 'Renta Fija'     ? flujoDir : 0;
    const rm = clase === 'Renta Mixta'    ? flujoDir : 0;

    flujos.push({ fecha, total: 0, deposito: 0, rv, rf, rm });
  });

  if (flujos.length === 0) return;

  flujos.sort((a, b) => a.fecha < b.fecha ? -1 : 1);

  const rows = flujos.map(f => [f.fecha, f.total, f.deposito, f.rv, f.rf, f.rm]);
  sheet.getRange(2, 1, rows.length, 6).setValues(rows);
  sheet.getRange(2, 1, rows.length, 1).setNumberFormat('yyyy-mm-dd');
  sheet.getRange(2, 2, rows.length, 5).setNumberFormat('"USD" #,##0.00');

  // v3.46: columnas ocultas H/I — simulan "qué pasaba si cada depósito/
  // extracción, en vez de entrar a la cartera, hubiera comprado/vendido
  // S&P 500 (SPY) ese mismo día" — para el benchmark money-weighted de
  // Portfolio. Solo se calculan para filas con Depósito/Extracción real
  // (col C ≠ 0); el IF corta el cálculo antes de llegar al GOOGLEFINANCE
  // en las demás filas, para no pedir más cotizaciones históricas de las
  // necesarias.
  sheet.getRange(2, 8, rows.length, 1).setFormulas(
    rows.map((r, i) => [`=IF(C${i + 2}<>0;${_formulaSPYHistorico('A' + (i + 2))};"")`])
  );
  sheet.getRange(2, 9, rows.length, 1).setFormulas(
    rows.map((r, i) => [`=IF(AND(C${i + 2}<>0;H${i + 2}<>"");-C${i + 2}/H${i + 2};0)`])
  );
  // Col K: mismo flujo que la TIR real (col C) para todas las filas de
  // Depósito/Extracción, pero con el valor FINAL simulado en la fila de
  // "valor actual" de más abajo en vez del valor real de la cartera —
  // así da un XIRR comparable, mismas fechas y montos de entrada/salida,
  // solo cambia en qué terminó esa plata.
  sheet.getRange(2, 11, rows.length, 1).setValues(rows.map(r => [r[2]]));

  // Último flujo: valor actual por clase
  const ultimaFila = rows.length + 2;
  sheet.getRange(ultimaFila, 1).setValue(new Date()).setNumberFormat('yyyy-mm-dd');
  sheet.getRange(ultimaFila, 2).setFormula(
    `=IFERROR(SUM(Posiciones!G:G)+IFERROR(VLOOKUP("Efectivo USD disponible";Portfolio!A:B;2;0);0)+IFERROR(VLOOKUP("Efectivo ARS disponible";Portfolio!A:B;2;0)/INDEX(CCL!B:B;MATCH(MAX(CCL!A:A);CCL!A:A;0));0);0)`
  );
  sheet.getRange(ultimaFila, 4).setFormula(
    `=IFERROR(SUMIF(Posiciones!X:X;"Renta Variable";Posiciones!G:G);0)`
  );
  sheet.getRange(ultimaFila, 5).setFormula(
    `=IFERROR(SUMIF(Posiciones!X:X;"Renta Fija";Posiciones!G:G);0)`
  );
  sheet.getRange(ultimaFila, 6).setFormula(
    `=IFERROR(SUMIF(Posiciones!X:X;"Renta Mixta";Posiciones!G:G);0)`
  );
  // Col K en esta fila: valor que tendrían hoy las acciones de SPY
  // "compradas" con cada depósito/extracción real (ver col I) — el
  // equivalente del total de col B, pero para el benchmark.
  // v3.49: si a algún depósito/extracción le faltó la cotización
  // histórica (col H vacía con C≠0 — puede pasar si GOOGLEFINANCE no
  // tiene ese día, o si está fallando por demasiados pedidos a la vez),
  // el XIRR de Portfolio quedaba corrupto en silencio con el agujero de
  // ese depósito (así salió un benchmark de -63% sin sentido). Ahora se
  // cuenta con COUNTIFS y, si falta alguno, queda en blanco — Portfolio
  // ya muestra "Sin datos suficientes" cuando XIRR no tiene con qué.
  const rangoCestaFila   = `C2:C${rows.length + 1}`;
  const rangoHestaFila   = `H2:H${rows.length + 1}`;
  sheet.getRange(ultimaFila, 11).setFormula(
    `=IF(COUNTIFS(${rangoCestaFila};"<>0";${rangoHestaFila};"")>0;"";` +
    `IFERROR(SUM(I2:I${rows.length + 1})*GOOGLEFINANCE("SPY");""))`
  );
}
// ─────────────────────────────────────────────
// XIRR
// ─────────────────────────────────────────────
function _xirr(flujos) {
  if (!flujos || flujos.length < 2) return null;
  if (!flujos.some(f => f.monto > 0)) return null;
  if (!flujos.some(f => f.monto < 0)) return null;

  const fechaBase = new Date(flujos[0].fecha + 'T12:00:00Z');

  const npv = (tasa) => flujos.reduce((sum, f) => {
    const dias = (new Date(f.fecha + 'T12:00:00Z') - fechaBase) / (1000 * 60 * 60 * 24);
    return sum + f.monto / Math.pow(1 + tasa, dias / 365);
  }, 0);

  let tasa = 0.1;
  for (let i = 0; i < 100; i++) {
    const fv = npv(tasa);
    const df = flujos.reduce((sum, fl) => {
      const dias = (new Date(fl.fecha + 'T12:00:00Z') - fechaBase) / (1000 * 60 * 60 * 24);
      return sum - (dias / 365) * fl.monto / Math.pow(1 + tasa, dias / 365 + 1);
    }, 0);
    if (Math.abs(df) < 1e-10) break;
    const nuevaTasa = tasa - fv / df;
    if (Math.abs(nuevaTasa - tasa) < 1e-6) { tasa = nuevaTasa; break; }
    tasa = nuevaTasa;
    if (tasa <= -1) tasa = -0.999;
  }
  if (!isFinite(tasa) || tasa <= -1) return null;
  if (tasa > 20 || tasa < -0.999) return null;
  return tasa;
}

// ─────────────────────────────────────────────
// INICIALIZAR HOJA INGRESOS_EGRESOS
// ─────────────────────────────────────────────
function _inicializarIngresosEgresos() {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  let   sheet = ss.getSheetByName(HOJAS.INGRESOS_EGRESOS);
  if (!sheet) {
    sheet = ss.insertSheet(HOJAS.INGRESOS_EGRESOS);
  }

  // Solo crear headers si la hoja está vacía
  if (sheet.getLastRow() > 0) return;

  sheet.getRange(1, 1, 1, 4)
    .setValues([['Fecha', 'Tipo', 'Monto', 'Moneda']])
    .setBackground('#1a73e8').setFontColor('white')
    .setFontWeight('bold').setHorizontalAlignment('center');

  // Nota
  sheet.getRange(2, 1, 1, 4)
    .setValue(
      '💡 Ingresá acá depósitos y extracciones manualmente.\n' +
      'Tipo: "Depósito" o "Extracción" | Moneda: "ARS" o "USD"'
    )
    .setFontColor('#666666').setFontStyle('italic').setWrap(true);
  sheet.setRowHeight(2, 50);

  // Formato de la columna Fecha
  sheet.getRange('A3:A1000').setNumberFormat('dd/mm/yyyy');
  sheet.autoResizeColumns(1, 4);
}

// ─────────────────────────────────────────────
// INICIALIZAR HOJAS
// ─────────────────────────────────────────────
function inicializarHojas() {
  const ui = SpreadsheetApp.getUi();
  const r  = ui.alert(
    '¿Crear/verificar todas las hojas del sistema?\n\n' +
    'Las hojas existentes no se borran.',
    ui.ButtonSet.YES_NO
  );
  if (r !== ui.Button.YES) return;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.values(HOJAS).forEach(nombre => {
    if (!ss.getSheetByName(nombre)) ss.insertSheet(nombre);
  });

  _setHeaders(HOJAS.MOVIMIENTOS, [
    'Nro. de Mov.','Nro. de Boleto','Tipo Mov.','Concert.','Liquid.',
    'Est','Cant. titulos','Precio','Comis.','Iva Com.','Otros Imp.',
    'Monto','Observaciones','Tipo Cuenta'
  ]);
  _setHeaders(HOJAS.CCL, ['Fecha','CCL','','⬅ Pegá acá el MEP histórico (col A=fecha, col B=valor)']);
  _setHeaders(HOJAS.EQUIVALENCIAS, [
    'Ticker_IOL','Ticker_Base','Ticker_NYSE','Nombre',
    'Moneda_Op','Clase','Tipo','Emisor_ON','Exchange_NYSE','Estado'
  ]);
  _setHeaders(HOJAS.RATIOS, [
    'Ticker_Base','Ratio_CEDEAR','Ratio_Subyacente',
    '','⬅ X:Y = X CEDEARs equivalen a Y acciones subyacentes'
  ]);

  _inicializarIngresosEgresos();
  _inicializarConfig();
  poblarEquivalencias();
  poblarRatios();

  ui.alert(
    '✅ Hojas verificadas.\n\n' +
    'PRÓXIMOS PASOS:\n\n' +
    '1️⃣  Menú → 🔐 Configurar Acceso IOL\n' +
    '2️⃣  Revisá la hoja "Config" — ahí se ajustan los targets de\n' +
    '     asignación y los umbrales de riesgo para ESTA planilla\n' +
    '     (cada persona puede tener los suyos, sin tocar el código)\n' +
    '3️⃣  Verificá que CCL tenga datos históricos de MEP\n' +
    '4️⃣  Ejecutá "🔄 Actualizar Todo"'
  );
}

// ─────────────────────────────────────────────
// POBLAR EQUIVALENCIAS Y RATIOS
// (mismas funciones que v2.0 — sin cambios)
// ─────────────────────────────────────────────
function poblarEquivalencias() {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(HOJAS.EQUIVALENCIAS);
  if (!sheet) return;

  const datos = [
    ['AAPL','AAPL','AAPL','Apple Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['AAPLD','AAPL','AAPL','Apple Inc. (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['ADBE','ADBE','ADBE','Adobe Systems','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['ADBED','ADBE','ADBE','Adobe Systems (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['ADCGLOA','ADCGLOA','','FCI/ON Adcap Global USD','USD','Renta Fija','FCI','Adcap',''],
    ['ADCUSAD','ADCUSAD','','FCI Adcap USD','USD','Renta Fija','FCI','Adcap',''],
    ['ADRDOLA','ADRDOLA','','FCI Adcap/ARS','ARS','Renta Fija','FCI','Adcap',''],
    ['AE38','AE38','','Bono Soberano AE38 (Ley Local)','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['AE38D','AE38','','Bono Soberano AE38 USD','USD','Renta Fija','Bono','Tesoro Nacional',''],
    ['AL30','AL30','','Bono Soberano AL30 (Ley Local)','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['AL30D','AL30','','Bono Soberano AL30 USD','USD','Renta Fija','Bono','Tesoro Nacional',''],
    ['AL29D','AL29','','Bono Soberano AL29 USD','USD','Renta Fija','Bono','Tesoro Nacional',''],
    ['AL35D','AL35D','','Bono Soberano AL35 USD','USD','Renta Fija','Bono','Tesoro Nacional',''],
    ['AMAT','AMAT','AMAT','Applied Materials Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['AMATD','AMAT','AMAT','Applied Materials Inc. USD','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['AMD','AMD','AMD','Advanced Micro Devices','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['AMDD','AMD','AMD','Advanced Micro Devices (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['AMGN','AMGN','AMGN','Amgen Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['AMZN','AMZN','AMZN','Amazon.com Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['AMZND','AMZN','AMZN','Amazon.com Inc. (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['ARKK','ARKK','ARKK','ARK Innovation ETF','ARS','Renta Variable','ETF','','NYSE'],
    ['ASML','ASML','ASML','ASML Holding N.V.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['ASMLD','ASML','ASML','ASML Holding (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['AXP','AXP','AXP','American Express Co.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['AXPD','AXP','AXP','American Express Co. (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['BA.C','BA.C','BAC','Bank of America','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['BAC','BA.C','BAC','Bank of America','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['BABA','BABA','BABA','Alibaba Group','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['BDC28','BDC28','','Bono Dual BDC28','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['BKNG','BKNG','BKNG','Booking Holdings','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['BKNGD','BKNG','BKNG','Booking Holdings (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['BMA','BMA','BMA','Banco Macro S.A.','ARS','Renta Variable','Accion','',''],
    ['BMA.D','BMA','BMA','Banco Macro S.A. USD','USD','Renta Variable','Accion','',''],
    ['BPOA7','BPOA7','','BOPREAL Serie 1A 2027','ARS','Renta Fija','Bono','BCRA',''],
    ['BPOB7','BPOB7','','BOPREAL Serie 1B 2027','ARS','Renta Fija','Bono','BCRA',''],
    ['BPOC7','BPOC7','','BOPREAL Serie 1C 2027','ARS','Renta Fija','Bono','BCRA',''],
    ['BPOD7','BPOD7','','BOPREAL Serie 1-D 2027','ARS','Renta Fija','Bono','BCRA',''],
    ['BPD7D','BPOD7','','BOPREAL Serie 1-D2 2027 (BCRA)','USD','Renta Fija','Bono','BCRA',''],
    ['BPY26','BPY6','','BOPREAL Serie 3 - 2026 (BCRA)','ARS','Renta Fija','Bono','BCRA',''],
    ['BRKB','BRKB','BRK-B','Berkshire Hathaway B','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['BRKBD','BRKB','BRK-B','Berkshire Hathaway B (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['BYMA','BYMA','','BYMA','ARS','Renta Variable','Accion','',''],
    ['C','C','C','Citigroup Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['COIN','COIN','COIN','Coinbase Global','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['COPX','COPX','COPX','Global X Copper Miners ETF','ARS','Renta Variable','ETF','','NYSE'],
    ['CRCEO','CRCEO','','ON CRCE serie O ARS','ARS','Renta Fija','ON','Celulosa',''],
    ['CRM','CRM','CRM','Salesforce Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['CRMD','CRM','CRM','Salesforce Inc. (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['CS47D','CS47O','','ON CS serie 47 USD','USD','Renta Fija','ON','Cresud',''],
    ['CS47O','CS47O','','ON CS serie 47 ARS','ARS','Renta Fija','ON','Cresud',''],
    ['CS48D','CS48O','','ON CS serie 48 USD','USD','Renta Fija','ON','Cresud',''],
    ['CS48O','CS48O','','ON CS serie 48 ARS','ARS','Renta Fija','ON','Cresud',''],
    ['DISN','DISN','DIS','The Walt Disney Co.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['DNC3O','DNC3O','','ON Edenor Clase 3 ARS','ARS','Renta Fija','ON','Edenor',''],
    ['DNC5O','DNC5O','','ON Edenor Clase 5 ARS','ARS','Renta Fija','ON','Edenor',''],
    ['DNC7D','DNC7O','','ON Edenor Clase 7 USD','USD','Renta Fija','ON','Edenor',''],
    ['DNC7O','DNC7O','','ON Edenor Clase 7 ARS','ARS','Renta Fija','ON','Edenor',''],
    ['EEM','EEM','EEM','iShares MSCI Emerging','ARS','Renta Variable','ETF','','NYSE'],
    ['EWZ','EWZ','EWZ','iShares MSCI Brazil','ARS','Renta Variable','ETF','','NYSE'],
    ['EWZD','EWZ','EWZ','iShares MSCI Brazil (USD)','USD','Renta Variable','ETF','','NYSE'],
    ['F','F','F','Ford Motor Company','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['FD','F','F','Ford Motor Company (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['GD29','GD29','','Global 2029','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['GD30','GD30','','Global 2030 (Ley Local)','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['GD35','GD35','','Global 2035 (Ley Local)','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['GD38','GD38','','Global 2038','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['GD41','GD41','','Global 2041 (Ley Local)','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['GD41D','GD41','','Global 2041 USD','USD','Renta Fija','Bono','Tesoro Nacional',''],
    ['GLOB','GLOB','GLOB','Globant S.A.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['GLOBD','GLOB','GLOB','Globant S.A. (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['GOOGL','GOOGL','GOOGL','Alphabet Inc. (A)','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['GOGLD','GOOGL','GOOGL','Alphabet Inc. (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['IBIT','IBIT','IBIT','iShares Bitcoin Trust','ARS','Renta Variable','ETF','','NASDAQ'],
    ['IBITD','IBIT','IBIT','iShares Bitcoin Trust (USD)','USD','Renta Variable','ETF','','NASDAQ'],
    ['IBM','IBM','IBM','IBM Corp.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['IBMD','IBM','IBM','IBM Corp. (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['INTC','INTC','INTC','Intel Corp.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['IRCFD','IRCFO','','ON IRSA serie F USD','USD','Renta Fija','ON','IRSA',''],
    ['IRCFO','IRCFO','','ON IRSA serie F ARS','ARS','Renta Fija','ON','IRSA',''],
    ['IRCPD','IRCPO','','ON IRSA serie P USD','USD','Renta Fija','ON','IRSA',''],
    ['IRCPO','IRCPO','','ON IRSA serie P ARS','ARS','Renta Fija','ON','IRSA',''],
    ['JD','JD','JD','JD.com Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['JDD','JD','JD','JD.com Inc. (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['JNJ','JNJ','JNJ','Johnson & Johnson','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['JNJD','JNJ','JNJ','Johnson & Johnson (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['KO','KO','KO','The Coca-Cola Co.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['KOD','KO','KO','The Coca-Cola Co. (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['LLY','LLY','LLY','Eli Lilly & Co.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['MCD','MCD','MCD',"McDonald's Corp.",'ARS','Renta Variable','CEDEAR','','NYSE'],
    ['MELI','MELI','MELI','MercadoLibre Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['MELID','MELI','MELI','MercadoLibre (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['META','META','META','Meta Platforms Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['METAD','META','META','Meta Platforms (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['MMM','MMM','MMM','3M Company','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['MO','MO','MO','Altria Group Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['MOD','MO','MO','Altria Group Inc. (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['MR39O','MR39O','','ON Mastellone ARS','ARS','Renta Fija','ON','Mastellone',''],
    ['MR39D','MR39O','','ON Mastellone USD','USD','Renta Fija','ON','Mastellone',''],
    ['MRK','MRK','MRK','Merck & Co.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['MSFT','MSFT','MSFT','Microsoft Corp.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['MSFTD','MSFT','MSFT','Microsoft Corp. (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['NFLX','NFLX','NFLX','Netflix Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['NFLXD','NFLX','NFLX','Netflix Inc. (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['NKE','NKE','NKE','Nike Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['NKED','NKE','NKE','Nike Inc. (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['NU','NU','NU','Nu Holdings Ltd.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['NUD','NU','NU','Nu Holdings Ltd. (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['NVDA','NVDA','NVDA','NVIDIA Corp.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['NVDAD','NVDA','NVDA','NVIDIA Corp. (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['ORCL','ORCL','ORCL','Oracle Corp.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['PAMP','PAMP','','Pampa Energía','ARS','Renta Variable','Accion','',''],
    ['PBR','PBR','PBR','Petrobras','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['PBRD','PBR','PBR','Petrobras (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['PEP','PEP','PEP','PepsiCo Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['PEPD','PEP','PEP','PepsiCo Inc. (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['PFE','PFE','PFE','Pfizer Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['PFED','PFE','PFE','Pfizer Inc. (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['PLTR','PLTR','PLTR','Palantir Technologies','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['PRPEDOB','PRPEDOB','','FCI Premier Performance Dólares B','USD','Renta Fija','FCI','',''],
    ['PRERMDB','PRERMDB','','FCI Premier Renta Mixta Dólares B','USD','Renta Fija','FCI','',''],
    ['PYPL','PYPL','PYPL','PayPal Holdings','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['QQQ','QQQ','QQQ','Invesco QQQ Trust','ARS','Renta Variable','ETF','','NASDAQ'],
    ['RIO','RIO','RIO','Rio Tinto PLC','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['RIOD','RIO','RIO','Rio Tinto PLC (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['RUCAD','RUCAO','','ON MSU Energy Clase 10 USD','USD','Renta Fija','ON','MSU Energy',''],
    ['RUCAO','RUCAO','','ON MSU Energy Clase 10 ARS','ARS','Renta Fija','ON','MSU Energy',''],
    ['RUCDD','RUCDO','','ON MSU Energy Clase 12 USD','USD','Renta Fija','ON','MSU Energy',''],
    ['SBUX','SBUX','SBUX','Starbucks Corp.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['SHOP','SHOP','SHOP','Shopify Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['SLV','SLV','SLV','iShares Silver Trust','ARS','Renta Variable','ETF','','NYSE'],
    ['SMH','SMH','SMH','VanEck Semiconductors','ARS','Renta Variable','ETF','','NASDAQ'],
    ['SPGI','SPGI','SPGI','S&P Global Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['SPGID','SPGI','SPGI','S&P Global Inc. (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['SPOT','SPOT','SPOT','Spotify Technology S.A.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['SPOTD','SPOT','SPOT','Spotify Technology (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['SPY','SPY','SPY','SPDR S&P 500 ETF','ARS','Renta Variable','ETF','','NYSE'],
    ['SPYD','SPY','SPY','SPDR S&P 500 ETF (USD)','USD','Renta Variable','ETF','','NYSE'],
    ['T','T','T','AT&T Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['TLCMD','TLCMO','','ON Telecom serie MD USD','USD','Renta Fija','ON','Telecom Argentina',''],
    ['TLCMO','TLCMO','','ON Telecom serie MD ARS','ARS','Renta Fija','ON','Telecom Argentina',''],
    ['TLCTD','TLCTO','','ON Telecom serie TD USD','USD','Renta Fija','ON','Telecom Argentina',''],
    ['TLCTO','TLCTO','','ON Telecom serie TD ARS','ARS','Renta Fija','ON','Telecom Argentina',''],
    ['TM','TM','TM','Toyota Motor Corp.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['TSLA','TSLA','TSLA','Tesla Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['TSLAD','TSLA','TSLA','Tesla Inc. (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['TSM','TSM','TSM','Taiwan Semiconductor Manufacturing','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['TSMD','TSM','TSM','Taiwan Semiconductor Manufacturing (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['TXN','TXN','TXN','Texas Instruments Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['UBER','UBER','UBER','Uber Technologies','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['UNH','UNH','UNH','UnitedHealth Group Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['UNHD','UNH','UNH','UnitedHealth Group (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['V','V','V','Visa Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['VD','V','V','Visa Inc. (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['VALE','VALE','VALE','Vale S.A.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['VALED','VALE','VALE','Vale S.A. (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['VIST','VIST','VIST','Vista Energy S.A.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['VISTD','VIST','VIST','Vista Energy (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['VSCRD','VSCRO','','ON Vista Energy serie R USD','USD','Renta Fija','ON','Vista Energy',''],
    ['VSCRO','VSCRO','','ON Vista Energy serie R ARS','ARS','Renta Fija','ON','Vista Energy',''],
    ['VSCVD','VSCVO','','ON Vista Energy serie V USD','USD','Renta Fija','ON','Vista Energy',''],
    ['VSCVO','VSCVO','','ON Vista Energy serie V ARS','ARS','Renta Fija','ON','Vista Energy',''],
    ['VZ','VZ','VZ','Verizon Communications','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['WFC','WFC','WFC','Wells Fargo & Co.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['WMT','WMT','WMT','Walmart Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['XLE','XLE','XLE','Energy Select SPDR','ARS','Renta Variable','ETF','','NYSE'],
    ['XLF','XLF','XLF','Financial Select SPDR','ARS','Renta Variable','ETF','','NYSE'],
    ['XLK','XLK','XLK','Technology Select SPDR','ARS','Renta Variable','ETF','','NYSE'],
    ['XLV','XLV','XLV','Health Care Select SPDR','ARS','Renta Variable','ETF','','NYSE'],
    ['XLVD','XLV','XLV','Health Care Select SPDR (USD)','USD','Renta Variable','ETF','','NYSE'],
    ['XOM','XOM','XOM','Exxon Mobil Corp.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['YFCJD','YFCJO','','ON YPF serie J USD','USD','Renta Fija','ON','YPF S.A.',''],
    ['YFCJO','YFCJO','','ON YPF serie J ARS','ARS','Renta Fija','ON','YPF S.A.',''],
    ['YM34D','YM34O','','ON YPF 2034 USD','USD','Renta Fija','ON','YPF S.A.',''],
    ['YM34O','YM34O','','ON YPF 2034 ARS','ARS','Renta Fija','ON','YPF S.A.',''],
    ['YM39D','YM39O','','ON YPF 2039 USD','USD','Renta Fija','ON','YPF S.A.',''],
    ['YM39O','YM39O','','ON YPF 2039 ARS','ARS','Renta Fija','ON','YPF S.A.',''],
    ['YMCIO','YMCIO','','ON YMC serie I ARS','ARS','Renta Fija','ON','YMC S.A.',''],
    ['YMCID','YMCIO','','ON YMC serie I USD','USD','Renta Fija','ON','YMC S.A.',''],
    ['YMCJO','YMCJO','','ON YMC serie J ARS','ARS','Renta Fija','ON','YMC S.A.',''],
    ['YMCJD','YMCJO','','ON YMC serie J USD','USD','Renta Fija','ON','YMC S.A.',''],
    ['YMCXO','YMCXO','','ON YMC serie X ARS','ARS','Renta Fija','ON','YMC S.A.',''],
    ['YMCXD','YMCXO','','ON YMC serie X USD','USD','Renta Fija','ON','YMC S.A.',''],
    ['YPFD','YPFD','','YPF S.A.','ARS','Renta Variable','Accion','',''],
    ['ZM','ZM','ZM','Zoom Video Communications','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    // ── Agregado automáticamente: unión de Equivalencias de Maki/Frank/Trini ──
    ['AL29','AL29','','Bono Soberano AL29','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['ALUA','ALUA','','Aluar Aluminio','ARS','Renta Variable','Accion','',''],
    ['AUY','AUY','AUY','Yamana Gold (fusionada con PAAS)','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['AVGO','AVGO','AVGO','Broadcom Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['BABAD','BABA','BABA','Alibaba Group (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    // v3.51: BA.CD (Bank of America USD) — confirmado en IOL (BCBA, t0) que
    // cotiza en USD (~12,1-12,3 al 11/12/2026). Faltaba del todo en
    // Equivalencias: quedó una fila vacía (sin tickerBase/moneda/clase) al
    // operarse por primera vez el 10/12/2026, y con la fila vacía la regla
    // general de moneda (v3.40) caía al fallback de Tipo Cuenta — que para
    // esa fila dice "Pesos" — dividiendo el monto en USD por el MEP de más
    // y subestimando el costo ~1650 veces.
    ['BA.CD','BA.C','BAC','Bank of America (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['BB','BB','BB','BlackBerry Ltd.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['BBAR','BBAR','','Banco Francés (BBVA)','ARS','Renta Variable','Accion','',''],
    ['BBD','BBD','BBD','Banco Bradesco ADR','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['BBDD','BBD','BBD','Banco Bradesco ADR (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['BDC24','BDC24','','Bono Dual BDC24','USD','Renta Fija','Bono','Tesoro Nacional',''],
    ['BIOX','BIOX','BIOX','Bioceres Crop Solutions','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['BP','BP','BP','BP PLC-Spons ADR','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['BPA7D','BPOA7','','BOPREAL Serie 1A 2027 USD','USD','Renta Fija','Bono','BCRA',''],
    ['BPB7D','BPOB7','','BOPREAL Serie 1B 2027 USD','USD','Renta Fija','Bono','BCRA',''],
    ['BPC7D','BPOC7','','BOPREAL Serie 1C 2027 USD','USD','Renta Fija','Bono','BCRA',''],
    ['BPD','BP','BP','BP PLC (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['BPO27','BPO27','','BOPREAL Serie 1 - 2027 (BCRA)','ARS','Renta Fija','Bono','BCRA',''],
    ['BPY6D','BPY6','','BOPREAL Serie 3-D 2026 (BCRA)','USD','Renta Fija','Bono','BCRA',''],
    ['BYMAD','BYMA','','BYMA - Bolsas y Mercados Argentinos','USD','Renta Variable','Accion','',''],
    ['CAT','CAT','CAT','Caterpillar Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['CATD','CAT','CAT','Caterpillar Inc.','USD','Renta Variable','CEDEAR','','NYSE'],
    ['CEPU','CEPU','','Central Puerto','ARS','Renta Variable','Accion','',''],
    ['CNXPOPA','CNXPOPA','','FCI Consultatio Pesos','ARS','Renta Mixta','FCI','',''],
    ['CONIOLA','CONIOLA','','FCI Adcap IOL Acciones Argentina Clase A','ARS','Renta Mixta','FCI','Adcap',''],
    ['COPXD','COPX','COPX','Global X Copper Miners ETF','USD','Renta Variable','ETF','','NYSEARCA'],
    ['COST','COST','COST','Costco Wholesale','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['CRES','CRES','','Cresud S.A.C.I.F. y A.','ARS','Renta Variable','Accion','',''],
    ['CRTAFAA','CRTAFAA','','FCI Adcap Renta Fija Argentina Clase A','ARS','Renta Mixta','FCI','Adcap',''],
    ['CSCO','CSCO','CSCO','Cisco Systems','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['CVX','CVX','CVX','Chevron Corp.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['DICP','DICP','','Discount Pesos CER','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['DISND','DISN','DIS','The Walt Disney Co.','USD','Renta Variable','CEDEAR','','NYSE'],
    ['DNC3D','DNC3O','','ON Edenor Clase 3 USD','USD','Renta Fija','ON','Edenor',''],
    ['DNC5D','DNC5O','','ON Edenor Clase 5 USD','USD','Renta Fija','ON','Edenor',''],
    ['EEMD','EEM','EEM','iShares MSCI Emerging','USD','Renta Variable','ETF','','NYSEARCA'],
    ['FCX','FCX','FCX','Freeport-McMoRan','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['GAMI','GAMI','','CEDEAR GAMI (verificar ticker NYSE)','ARS','Renta Variable','CEDEAR','',''],
    ['GD30D','GD30','','Global 2030 USD','USD','Renta Fija','Bono','Tesoro Nacional',''],
    ['GD35D','GD35','','Global 2035 USD','USD','Renta Fija','Bono','Tesoro Nacional',''],
    ['GD38D','GD38','','Global 2038 USD','USD','Renta Fija','Bono','Tesoro Nacional',''],
    ['GDX','GDX','GDX','VanEck Gold Miners','ARS','Renta Variable','ETF','','NYSE'],
    ['GGAL','GGAL','','Grupo Galicia','ARS','Renta Variable','Accion','',''],
    ['GLD','GLD','GLD','SPDR Gold Trust','ARS','Renta Variable','ETF','','NYSE'],
    ['GS','GS','GS','Goldman Sachs','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['HMY','HMY','HMY','Harmony Gold Mining','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['INTCD','INTC','INTC','Intel Corp. (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['ITUB','ITUB','ITUB','Itaú Unibanco','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['IVV','IVV','IVV','iShares Core S&P 500','ARS','Renta Variable','ETF','','NYSE'],
    ['IWM','IWM','IWM','iShares Russell 2000','ARS','Renta Variable','ETF','','NYSE'],
    ['JPM','JPM','JPM','JPMorgan Chase','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['JPMD','JPM','JPM','JPMorgan Chase  (USD)','USD','Renta Variable','CEDEAR','','NYSE'],
    ['LEDE','LEDE','','Ledesma S.A.','ARS','Renta Variable','Accion','',''],
    ['LOMA','LOMA','','Loma Negra C.I.A.S.A.','ARS','Renta Variable','Accion','',''],
    ['MA','MA','MA','Mastercard Inc.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['MIRG','MIRG','','Mirgor S.A.','ARS','Renta Variable','Accion','',''],
    ['MRCAO','MRCAO','','ON MRCA serie O ARS','ARS','Renta Fija','ON','Mastellone',''],
    ['OXY','OXY','OXY','Occidental Petroleum','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['PAMPD','PAMP','','Pampa Energía','USD','Renta Variable','Accion','',''],
    ['PARP','PARP','','Par Pesos (Ley Local)','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['PBA25','PBA25','','Bono Provincia Buenos Aires 2025','USD','Renta Fija','Bono','Pcia. Buenos Aires',''],
    ['PBY22','PBY22','','Bono PBY22','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['QQQD','QQQ','QQQ','Invesco QQQ Trust','USD','Renta Variable','ETF','','NASDAQ'],
    ['RUCDO','RUCDO','','ON MSU Energy Clase 12 ARS','ARS','Renta Fija','ON','MSU Energy',''],
    ['SUPV','SUPV','','Banco Supervielle','ARS','Renta Variable','Accion','',''],
    ['T2X3','T2X3','','Bono CER T2X3','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['T2X4','T2X4','','Bono CER T2X4','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['TD','T','T','AT&T Inc.','USD','Renta Variable','CEDEAR','','NYSE'],
    ['TECO2','TECO2','','Telecom Argentina S.A.','ARS','Renta Variable','Accion','',''],
    ['TGT','TGT','TGT','Target Corp.','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['TLCPD','TLCPO','','ON Telecom serie PO USD','USD','Renta Fija','ON','Telecom Argentina',''],
    ['TLCPO','TLCPO','','ON Telecom serie PO ARS','ARS','Renta Fija','ON','Telecom Argentina',''],
    ['TMD','TM','TM','Toyota Motor Corp.','USD','Renta Variable','CEDEAR','','NYSE'],
    ['TO23','TO23','','Bono TO23','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['TO26','TO26','','Bono TO26','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['TRIP','TRIP','TRIP','Tripadvisor Inc.','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['TV22','TV22','','Bono TV22 (Dólar linked)','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['TV24','TV24','','Bono TV24 (Dólar linked)','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['TX22','TX22','','Bono CER TX22','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['TX23','TX23','','Bono CER TX23','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['TX24','TX24','','Bono CER TX24','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['TX26','TX26','','Bono CER TX26','ARS','Renta Fija','Bono','Tesoro Nacional',''],
    ['TXAR','TXAR','','Ternium Argentina','ARS','Renta Variable','Accion','',''],
    ['UBERD','UBER','UBER','Uber Technologies','USD','Renta Variable','CEDEAR','','NYSE'],
    ['WBA','WBA','WBA','Walgreens Boots Alliance','ARS','Renta Variable','CEDEAR','','NASDAQ'],
    ['WBAD','WBA','WBA','Walgreens Boots Alliance (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
    ['XYZ','XYZ','XYZ','Block Inc. (ex-Square)','ARS','Renta Variable','CEDEAR','','NYSE'],
    ['YMCHD','YMCHO','','ON YMC serie H','USD','Renta Fija','ON','YMC S.A.',''],
    ['YMCHO','YMCHO','','ON YMC serie H ARS','ARS','Renta Fija','ON','YMC S.A.',''],
    ['ZMD','ZM','ZM','Zoom Video (USD)','USD','Renta Variable','CEDEAR','','NASDAQ'],
  ];

  const existentes = new Set(
    sheet.getDataRange().getValues().slice(1)
      .map(fila => String(fila[0]).trim()).filter(Boolean)
  );
  const porAgregar = datos.filter(d => !existentes.has(d[0]));
  if (porAgregar.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, porAgregar.length, 9).setValues(porAgregar);
    sheet.autoResizeColumns(1, 9);
  }
}

function poblarRatios() {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(HOJAS.RATIOS);
  if (!sheet) return;

  const datos = [
    ['AAPL',20,1],['AMZN',144,1],['MSFT',30,1],['GOOGL',58,1],['NVDA',24,1],
    ['META',24,1],['TSLA',15,1],['NFLX',48,1],['BRKB',22,1],['JPM',15,1],
    ['V',18,1],['MA',33,1],['JNJ',15,1],['UNH',33,1],['HD',32,1],
    ['PG',15,1],['KO',5,1],['PEP',18,1],['MCD',24,1],['DIS',12,1],
    ['MELI',120,1],['NU',2,1],['GLOB',18,1],['BABA',9,1],['INTC',5,1],
    ['AMD',10,1],['QCOM',11,1],['AVGO',39,1],['TSM',9,1],['CSCO',5,1],['IBM',15,1],
    ['ORCL',3,1],['ADBE',44,1],['CRM',18,1],['COIN',27,1],['PLTR',3,1],
    ['UBER',2,1],['PYPL',8,1],['SHOP',107,1],['BKNG',700,1],
    ['SPY',20,1],['QQQ',20,1],['GLD',50,1],['SLV',6,1],['GDX',10,1],
    ['EWZ',2,1],['EEM',5,1],['ARKK',10,1],['SMH',50,1],['IWM',10,1],
    ['XLF',2,1],['XLE',2,1],['XLK',46,1],['XLV',29,1],['COPX',5,1],
    ['VALE',2,1],['PBR',1,1],['ITUB',1,1],['FCX',3,1],['BAC',4,1],
    ['C',3,1],['WFC',5,1],['GS',13,1],['XOM',10,1],['CVX',16,1],
    ['OXY',5,1],['AMGN',30,1],['PFE',4,1],['MRK',5,1],['LLY',56,1],
    ['NKE',12,1],['SBUX',12,1],['WMT',18,1],['TGT',24,1],['COST',48,1],
    ['DISN',12,1],['F',1,1],['RIO',8,1],['SPOT',28,1],['T',4,1],
    ['TXN',10,1],['ASML',44,1],['CAT',12,1],['AUY',3,1],['HMY',2,1],
    ['VIST',2,1],['SPGI',33,1],['AXP',10,1],['IBIT',5,1],['AMAT',5,1],
    // ── Agregado automáticamente: unión de Ratios_CEDEAR de Maki/Frank/Trini ──
    ['AAL',2,1],
    ['ABEV',1,3],
    ['BBD',1,1],
    ['BP',5,1],
    ['DAL',8,1],
    ['EFA',18,1],
    ['GM',6,1],
    ['IVV',692,1],
    ['MO',4,1],
    ['NEM',3,1],
    ['PAAS',3,1],
    ['SNOW',30,1],
    ['UAL',5,1],
    ['VEA',10,1],
    ['WBA',3,1],
  ];

  const existentes = new Set(
    sheet.getDataRange().getValues().slice(1)
      .map(fila => String(fila[0]).trim()).filter(Boolean)
  );
  const porAgregar = datos.filter(d => !existentes.has(d[0]));
  if (porAgregar.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, porAgregar.length, 3).setValues(porAgregar);
  }
}



function diagnosticarMovimientos() {
  const ui = SpreadsheetApp.getUi();
  try {
    const ss       = SpreadsheetApp.getActiveSpreadsheet();
    const sheetMov = ss.getSheetByName(HOJAS.MOVIMIENTOS);
    const datos    = sheetMov.getDataRange().getValues();

    // Detectar fecha más reciente en la hoja
let maxFecha = null;
datos.slice(1).forEach(fila => {
  const val = fila[3]; // Col D = Concert.
  let fechaObj = null;
  
  if (val instanceof Date && !isNaN(val)) {
    fechaObj = val;
  } else if (typeof val === 'number' && val > 40000) {
    // Número de serie de Excel → convertir a fecha
    // Excel cuenta desde 1/1/1900, con bug del año 1900
    fechaObj = new Date((val - 25569) * 86400 * 1000);
  } else if (typeof val === 'string' && val.includes('/')) {
    const p = val.split('/');
    if (p.length === 3) fechaObj = new Date(p[2], p[1]-1, p[0]);
  }
  
  if (fechaObj && !isNaN(fechaObj)) {
    const fd = _fmtFecha(fechaObj);
    if (fd && (!maxFecha || fd > maxFecha)) maxFecha = fd;
  }
});

    // Calcular desde donde buscaría
    let desde;
    if (maxFecha) {
      const d = new Date(maxFecha + 'T12:00:00Z');
      d.setDate(d.getDate() - 7);
      desde = _fmtFecha(d);
    } else {
      desde = 'sin fecha';
    }

    const hasta = _fmtFecha(new Date());

    // Traer operaciones
    const operaciones = _fetchIOL(
      `/api/operaciones?fechaDesde=${desde}&fechaHasta=${hasta}`
    );

    // Leer nros existentes
    const nrosMov = new Set(
      datos.slice(1).map(f => String(f[0]).trim()).filter(Boolean)
    );

    let terminadas  = 0;
    let duplicadas  = 0;
    let nuevas      = 0;
    let ejemploNuevo = null;

    operaciones.forEach(op => {
      const estado = String(op.estado || '').toLowerCase();
      if (estado !== 'terminada') return;
      terminadas++;

      const nro = String(op.numero || '').trim();
      if (nrosMov.has(nro)) {
        duplicadas++;
      } else {
        nuevas++;
        if (!ejemploNuevo) ejemploNuevo = op;
      }
    });

    ui.alert(
      `📊 DIAGNÓSTICO MOVIMIENTOS\n\n` +
      `Última fecha en hoja: ${maxFecha}\n` +
      `Buscando desde: ${desde}\n` +
      `Buscando hasta: ${hasta}\n\n` +
      `Total operaciones API: ${operaciones.length}\n` +
      `Terminadas: ${terminadas}\n` +
      `Ya en hoja (duplicadas): ${duplicadas}\n` +
      `Nuevas a agregar: ${nuevas}\n\n` +
      (ejemploNuevo ? `Ejemplo nuevo:\n${JSON.stringify(ejemploNuevo, null, 2).substring(0, 300)}` : 'Sin ejemplos nuevos')
    );

  } catch(e) {
    ui.alert('❌ Error: ' + e.message + '\n' + e.stack);
  }
}


// ─────────────────────────────────────────────
// DIAGNÓSTICO — SALDO IOL
// Si "Actualizar Todo" no trae saldo disponible (ni ARS ni USD), esto
// muestra la respuesta cruda de /api/v2/estadocuenta y cómo la está
// interpretando _actualizarSaldoIOL(), para distinguir entre "no hay
// nada en efectivo" (real) y "algo no matchea al parsear" (bug).
// ─────────────────────────────────────────────
function diagnosticarSaldoIOL() {
  const ui = SpreadsheetApp.getUi();
  try {
    const data = _fetchIOL('/api/v2/estadocuenta');
    const cuentas = Array.isArray(data.cuentas) ? data.cuentas : [];

    let saldoUSD = 0, saldoARS = 0;
    const detalle = cuentas.map(cuenta => {
      const monedaOriginal = String(cuenta.moneda || '');
      const monedaNorm = monedaOriginal.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const disp = parseFloat(cuenta.disponible || 0);
      const esUSD = monedaNorm.includes('dolar');
      if (esUSD) saldoUSD += disp; else saldoARS += disp;
      return `  número: ${cuenta.numero} | tipo: ${cuenta.tipo} | moneda: "${monedaOriginal}" → interpretado como ${esUSD ? 'USD' : 'ARS'} | disponible: ${disp}`;
    }).join('\n');

    const mensaje =
      `Cuentas encontradas: ${cuentas.length}\n\n${detalle}\n\n` +
      `TOTAL interpretado → USD: ${saldoUSD.toFixed(2)} | ARS: ${saldoARS.toFixed(2)}`;

    Logger.log(mensaje);
    ui.alert('🔍 Diagnóstico: Saldo IOL\n\n' + mensaje.substring(0, 1500));
  } catch(e) {
    ui.alert('❌ Error consultando /api/v2/estadocuenta: ' + e.message);
  }
}

// ─────────────────────────────────────────────
// DIAGNÓSTICO — VALOR TOTAL VS IOL
// El total "Valor Actual" del sheet se calcula de abajo hacia arriba
// (suma de cantidad × precio de cada posición en Posiciones). IOL tiene
// su propio total oficial (titulosValorizados, por cuenta) en
// /api/v2/estadocuenta — si no coinciden, hay un error en algún lado
// (precio, split no detectado, ticker mal clasificado, etc.) que esto
// ayuda a acotar antes de salir a buscarlo posición por posición.
// ─────────────────────────────────────────────
function diagnosticarValorTotal() {
  const ui = SpreadsheetApp.getUi();
  try {
    const data    = _fetchIOL('/api/v2/estadocuenta');
    const cuentas = Array.isArray(data.cuentas) ? data.cuentas : [];
    const mep     = _getMEPActual();

    let valorizadoUSD = 0, valorizadoARS = 0;
    const detalle = cuentas.map(cuenta => {
      const monedaOriginal = String(cuenta.moneda || '');
      const monedaNorm = monedaOriginal.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const val   = parseFloat(cuenta.titulosValorizados || 0);
      const esUSD = monedaNorm.includes('dolar');
      if (esUSD) valorizadoUSD += val; else valorizadoARS += val;
      return `  número: ${cuenta.numero} | moneda: "${monedaOriginal}" | titulosValorizados: ${val}`;
    }).join('\n');

    const valorizadoARSenUSD = mep > 0 ? valorizadoARS / mep : 0;
    const totalIOL = valorizadoUSD + valorizadoARSenUSD;

    // Total que calcula el sheet — suma de Posiciones!G (Valor USD)
    const ss      = SpreadsheetApp.getActiveSpreadsheet();
    const posSheet = ss.getSheetByName(HOJAS.POSICIONES);
    let totalSheet = 0;
    if (posSheet) {
      const posData = posSheet.getDataRange().getValues();
      for (let i = 1; i < posData.length; i++) {
        const v = parseFloat(posData[i][6]); // col G
        if (!isNaN(v)) totalSheet += v;
      }
    }

    const diferencia    = totalIOL - totalSheet;
    const diferenciaPct = totalIOL > 0 ? diferencia / totalIOL : 0;

    const mensaje =
      `Por cuenta (según IOL):\n${detalle}\n\n` +
      `IOL — Valorizado USD directo: ${valorizadoUSD.toFixed(2)}\n` +
      `IOL — Valorizado ARS: ${valorizadoARS.toFixed(2)} → en USD (MEP ${mep.toFixed(2)}): ${valorizadoARSenUSD.toFixed(2)}\n` +
      `IOL — TOTAL valorizado (USD): ${totalIOL.toFixed(2)}\n\n` +
      `Sheet — Suma de Posiciones!G (Valor USD): ${totalSheet.toFixed(2)}\n\n` +
      `Diferencia: ${diferencia.toFixed(2)} USD (${(diferenciaPct * 100).toFixed(1)}%)`;

    Logger.log(mensaje);
    ui.alert('🔍 Diagnóstico: Valor Total vs IOL\n\n' + mensaje.substring(0, 1500));
  } catch(e) {
    ui.alert('❌ Error: ' + e.message);
  }
}

// ─────────────────────────────────────────────
// DIAGNÓSTICO — MOVIMIENTOS DE CUENTA (depósitos/extracciones)
// /api/operaciones NO trae depósitos/extracciones (son movimientos de
// cuenta, no operaciones de mercado) — por eso hoy se cargan a mano en
// Ingresos_Egresos. Este diagnóstico prueba varios endpoints candidatos
// para encontrar dónde vive ese dato y así poder automatizarlo.
// ─────────────────────────────────────────────
function diagnosticarMovimientosCuenta() {
  const ui = SpreadsheetApp.getUi();
  const hasta = _fmtFecha(new Date());
  const desdeDate = new Date();
  desdeDate.setDate(desdeDate.getDate() - 90);
  const desde = _fmtFecha(desdeDate);

  // Rondas 1-3 (/api/v2/estadocuenta/..., /api/v2/movimientos/...,
  // /cuentas-bancarias/movimientos) dieron 500 o 404 en todas sus variantes
  // — "/cuentas-bancarias/..." parece no existir en este host.
  // Ronda 4: nuestro importador usa /api/operaciones (v1, sin versión). El
  // código fuente real de otro cliente de esta misma API usa /api/v2/
  // operaciones — y v2 podría ser el endpoint más amplio que junta trades
  // Y movimientos de cuenta (depósitos/créditos) en un solo listado.
  const intentos = [
    { ep: `/api/v2/operaciones?fechaDesde=${desde}&fechaHasta=${hasta}`, metodo: 'GET', body: null },
  ];

  const resultados = [];
  intentos.forEach(({ ep, metodo, body }) => {
    const etiqueta = `${metodo} ${ep}${body ? ' (body: ' + JSON.stringify(body) + ')' : ''}`;
    try {
      const data = _fetchIOL(ep, metodo, body);
      const texto = JSON.stringify(data);
      // Contar cuántas entradas tienen un "tipo" que no sea Compra/Venta,
      // como pista rápida de si hay movimientos de depósito/crédito mezclados.
      let pistaTipos = '';
      if (Array.isArray(data)) {
        const tipos = {};
        data.forEach(op => { const t = op.tipo || op.movement_type_name || '?'; tipos[t] = (tipos[t]||0)+1; });
        pistaTipos = `\n\nTipos encontrados (${data.length} filas): ${JSON.stringify(tipos)}`;
      }
      resultados.push(`✅ ${etiqueta}${pistaTipos}\n${texto.substring(0, 1500)}${texto.length > 1500 ? '…' : ''}`);
    } catch(e) {
      resultados.push(`❌ ${etiqueta}\n${e.message.substring(0, 150)}`);
    }
  });

  const mensaje = resultados.join('\n\n─────────────\n\n');
  Logger.log(mensaje);
  ui.alert(
    '🔍 Diagnóstico: movimientos de cuenta (ronda 4 — /api/v2/operaciones)\n\n' +
    'Detalle completo (con más caracteres del JSON) en\n' +
    'Extensiones → Apps Script → Ejecuciones (o Ver → Registros).\n\n' +
    mensaje.substring(0, 1500)
  );
}

function diagnosticarPosiciones() {
  const ui = SpreadsheetApp.getUi();
  try {
    const movs = procesarMovimientos();
    
    // Contar por tipo
    const porTipo = {};
    movs.forEach(m => {
      porTipo[m.tipo] = (porTipo[m.tipo] || 0) + 1;
    });

    // Ver cuántos tienen tickerBase
    const conTicker    = movs.filter(m => m.tickerBase).length;
    const sinTicker    = movs.filter(m => !m.tickerBase).length;
    const conMontoUSD  = movs.filter(m => m.montoUSD !== null).length;

    // Simular calcularPosiciones parcialmente
    const posiciones = {};
    movs.forEach(m => {
      if (['DEPOSITO','EXTRACCION','CREDITO','DEBITO','OTRO'].includes(m.tipo)) return;
      if (m.tipo === null) return;
      if (!m.tickerBase) return;
      if (!posiciones[m.tickerBase]) posiciones[m.tickerBase] = 0;
      posiciones[m.tickerBase]++;
    });

    const abiertas = Object.keys(posiciones).length;
    const primeros5 = movs.slice(0, 5).map(m => 
      `${m.fecha} | ${m.tipo} | ${m.tickerBase} | USD: ${m.montoUSD}`
    ).join('\n');

    ui.alert(
      `📊 DIAGNÓSTICO POSICIONES\n\n` +
      `Total movimientos procesados: ${movs.length}\n` +
      `Con tickerBase: ${conTicker}\n` +
      `Sin tickerBase: ${sinTicker}\n` +
      `Con montoUSD: ${conMontoUSD}\n\n` +
      `Tickers únicos encontrados: ${abiertas}\n\n` +
      `Tipos de movimiento:\n${JSON.stringify(porTipo, null, 2)}\n\n` +
      `Primeros 5 movimientos:\n${primeros5}`
    );
  } catch(e) {
    ui.alert('❌ Error: ' + e.message + '\n' + e.stack);
  }
}

// ═══════════════════════════════════════════════════════════════
// BLOQUE 5 — RADAR DE OPORTUNIDADES
// ═══════════════════════════════════════════════════════════════

function generarRadar() {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  let sheet   = ss.getSheetByName('Radar');
  if (!sheet) sheet = ss.insertSheet('Radar');
  sheet.clearContents();
  sheet.clearFormats();

  // Paleta de colores
  const C = {
    TITULO   : '#1a1a2e',
    SUBTITULO: '#16213e',
    VERDE    : '#d4edda',
    AMARILLO : '#fff3cd',
    ROJO     : '#f8d7da',
    GRIS     : '#f8f9fa',
    BLANCO   : '#ffffff',
    TEXTO    : '#212529',
  };

  let f = 1;

  // ── Helper escribir celda ────────────────────────────────────
  function tit(fila, texto) {
    sheet.getRange(fila, 1, 1, 4).merge()
      .setValue(texto)
      .setBackground(C.TITULO)
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setFontSize(11);
  }

  function subtit(fila, cols) {
    const r = sheet.getRange(fila, 1, 1, cols);
    r.setBackground(C.SUBTITULO)
     .setFontColor('#ffffff')
     .setFontWeight('bold')
     .setFontSize(9);
  }

  function fila(fila, valores, color) {
    const r = sheet.getRange(fila, 1, 1, valores.length);
    r.setValues([valores]);
    if (color) r.setBackground(color);
  }

  // Config de ESTA planilla — targets y umbrales pueden ser distintos
  // para cada persona (Maki, Frank, Trini, ...) sin tocar el código.
  const config = _cargarConfig();

  // Posiciones — se leen UNA sola vez y se reutilizan en varias secciones
  // (concentración, arbitraje, alertas RF) en vez de re-leer la hoja cada vez.
  const posSheet = ss.getSheetByName(HOJAS.POSICIONES);
  const posData  = posSheet ? posSheet.getDataRange().getValues() : [];

  // Candidatos de Renta Variable para sugerir en el rebalanceo, según qué
  // tan por debajo/arriba de tu propio costo promedio está cada tenencia.
  // v3.47: esto todavía leía la columna S de Posiciones (Prima/Desc vs.
  // precio teórico), que v3.44 dejó vacía al sacar esa comparación — con
  // la columna vacía, `isNaN(prima)` daba true SIEMPRE y esta función
  // devolvía `[]` en silencio, así que la "Acción Sugerida" de Renta
  // Variable (sección 1 del Radar) venía mostrando el monto a comprar/
  // vender sin ningún ticker sugerido desde v3.44. Reencontrado al
  // revisar referencias sueltas a "precio teórico" después de sacarlo.
  function _candidatosRV(direccion) {
    const candidatos = [];
    for (let i = 1; i < posData.length; i++) {
      const clase = String(posData[i][23] || '');
      if (clase !== 'Renta Variable') continue;
      const ticker     = String(posData[i][0] || '').trim();
      const precioProm = parseFloat(posData[i][3]) || 0;
      const precioUSD  = parseFloat(posData[i][4]) || 0;
      if (!ticker || !precioProm || !precioUSD) continue;
      const distancia = (precioUSD - precioProm) / precioProm;
      candidatos.push({ ticker, distancia });
    }
    candidatos.sort((a, b) => direccion === 'comprar' ? a.distancia - b.distancia : b.distancia - a.distancia);
    return candidatos.slice(0, 2).map(c => `${c.ticker} (${(c.distancia * 100).toFixed(1)}%)`);
  }

  // ════════════════════════════════════════════════════════════
  // SECCIÓN 1 — DESBALANCEO Y REBALANCEO ACCIONABLE
  // ════════════════════════════════════════════════════════════
  tit(f, '  📊  DESBALANCEO VS POLÍTICA DE INVERSIÓN');
  f++;

  // Headers
  const h1 = sheet.getRange(f, 1, 1, 6);
  h1.setValues([['Clase', 'Target', 'Actual', 'Diferencia', 'Estado', 'Acción Sugerida']]);
  subtit(f, 6);
  f++;

  // Leer distribución actual y valor total desde Portfolio
  const port = ss.getSheetByName(HOJAS.PORTFOLIO);
  let pctRV = 0, pctRF = 0, pctRM = 0, totalPortfolio = 0, totalDisponible = 0;
  if (port) {
    const portData = port.getDataRange().getValues();
    portData.forEach(r => {
      const label = String(r[0]).trim();
      const val   = parseFloat(r[1]) || 0;
      if (label === '% Renta Variable')        pctRV = val;
      if (label === '% Renta Fija')            pctRF = val;
      if (label === '% Renta Mixta / FCI')     pctRM = val;
      if (label === 'TOTAL PORTFOLIO (USD)')   totalPortfolio = val;
      if (label === 'Total Disponible USD')    totalDisponible = val;
    });
  }

  const targets = [
    { clase: 'Renta Variable', target: config.targetRV, actual: pctRV },
    { clase: 'Renta Fija',     target: config.targetRF, actual: pctRF },
    { clase: 'Renta Mixta / FCI', target: config.targetRM, actual: pctRM },
  ];

  targets.forEach(t => {
    const diff  = t.actual - t.target;
    const absDiff = Math.abs(diff);
    const estado = absDiff < 0.05 ? '✅ OK'
                 : absDiff < 0.10 ? '🟡 Revisar'
                 : '🔴 Desbalanceado';
    const color  = absDiff < 0.05 ? C.VERDE
                 : absDiff < 0.10 ? C.AMARILLO
                 : C.ROJO;
    const signo  = diff >= 0 ? '+' : '';

    // Monto sugerido a comprar (+) o vender (−) para volver al target.
    let accion = '—';
    if (absDiff >= config.rebalanceoMin && totalPortfolio > 0) {
      const montoAjuste = -diff * totalPortfolio;
      accion = (montoAjuste > 0 ? 'Comprar ≈ USD ' : 'Vender ≈ USD ')
        + Math.abs(montoAjuste).toFixed(0);
      if (t.clase === 'Renta Variable') {
        const candidatos = _candidatosRV(montoAjuste > 0 ? 'comprar' : 'vender');
        if (candidatos.length) accion += ' → ' + candidatos.join(', ');
      }
    }

    fila(f, [
      t.clase,
      (t.target * 100).toFixed(0) + '%',
      (t.actual * 100).toFixed(1) + '%',
      signo + (diff * 100).toFixed(1) + '%',
      estado,
      accion
    ], color);
    f++;
  });

  f++;

  // ════════════════════════════════════════════════════════════
  // SECCIÓN 2 — SUGERENCIA DE INVERSIÓN (dinero disponible)
  // Mirada de "asesor largo placista": priorizar sumar a lo que ya se
  // tiene, comprando donde el precio está más lejos de tu propio costo
  // promedio (Renta Variable) o donde la TIR actual es mejor (Renta
  // Fija), sin superar los límites de concentración ni gastar más de lo
  // que hay realmente disponible.
  // v3.44: Renta Variable rankeaba por Prima/Desc % contra el precio
  // teórico NYSE/ratio — se sacó (ver nota en generarPosiciones: un
  // CEDEAR arbitrado no se aleja en serio de su teórico, esa prima era
  // ruido, no una señal accionable). Ahora rankea por qué tan por debajo
  // de tu propio costo promedio está cotizando cada ticker — la lógica
  // de "promediar a la baja", sin depender de ningún dato externo.
  // ════════════════════════════════════════════════════════════
  tit(f, '  💡  SUGERENCIA DE INVERSIÓN — ¿DÓNDE PONER EL EFECTIVO DISPONIBLE?');
  f++;

  if (totalDisponible <= 1) {
    fila(f, [
      'No hay efectivo disponible para sugerir (revisar "Efectivo Disponible" en Portfolio).',
      '', '', ''
    ], C.GRIS);
    f++;
  } else {
    sheet.getRange(f, 1, 1, 4).merge()
      .setValue(
        `Con USD ${totalDisponible.toFixed(2)} disponibles: como inversora de largo plazo, ` +
        `conviene priorizar sumar a lo que ya tenés antes que abrir posiciones nuevas — ` +
        `comprando donde el precio está más lejos de su valor real, sin pasarte de tus ` +
        `propios límites de concentración (hoja Config).`
      )
      .setFontStyle('italic').setFontColor('#666666').setWrap(true);
    sheet.setRowHeight(f, 42);
    f++;

    sheet.getRange(f, 1, 1, 4).setValues([['Ticker', 'Clase', 'Motivo', 'Monto Sugerido']]);
    subtit(f, 4);
    f++;

    // Reparte un presupuesto entre candidatos ya ordenados por prioridad,
    // sin superar el techo de concentración (config.tickerAlerta) ni
    // poner más de un tercio del presupuesto de esa clase en un solo
    // ticker (para no concentrar todo en la primera oportunidad).
    function _repartir(candidatos, presupuesto) {
      const sugerencias = [];
      let restante = presupuesto;
      for (const c of candidatos) {
        if (restante < 1) break;
        const techo = totalPortfolio > 0 ? totalPortfolio * config.tickerAlerta : Infinity;
        const espacio = Math.max(0, techo - (c.valorUSD || 0));
        const monto = Math.min(restante, espacio, presupuesto / 3);
        if (monto < 1) continue;
        sugerencias.push({ ticker: c.ticker, motivo: c.motivo, monto });
        restante -= monto;
      }
      return { sugerencias, restante };
    }

    // Candidatos Renta Variable: más lejos por debajo de tu propio costo
    // promedio primero (promediar a la baja) — ver nota más arriba.
    const candRV = [];
    for (let i = 1; i < posData.length; i++) {
      if (String(posData[i][23] || '') !== 'Renta Variable') continue;
      const ticker     = String(posData[i][0] || '').trim();
      const precioProm = parseFloat(posData[i][3]) || 0;
      const precioUSD  = parseFloat(posData[i][4]) || 0;
      const valorUSD   = parseFloat(posData[i][6]) || 0;
      if (!ticker || !precioProm || !precioUSD) continue;
      const distancia = (precioUSD - precioProm) / precioProm;
      candRV.push({
        ticker, valorUSD,
        distancia,
        motivo: `${distancia <= 0 ? '🟢' : '🟡'} ${(distancia * 100).toFixed(1)}% vs tu propio costo promedio`,
      });
    }
    candRV.sort((a, b) => a.distancia - b.distancia);

    // Candidatos Renta Fija: mejor TIR actual primero
    const candRF = [];
    for (let i = 1; i < posData.length; i++) {
      if (String(posData[i][23] || '') !== 'Renta Fija') continue;
      const ticker = String(posData[i][0] || '').trim();
      const tir    = parseFloat(posData[i][12]);
      const valorUSD = parseFloat(posData[i][6]) || 0;
      if (!ticker || isNaN(tir)) continue;
      candRF.push({ ticker, valorUSD, tir, motivo: `TIR actual ${(tir * 100).toFixed(2)}% — la mejor entre tus bonos/ONs` });
    }
    candRF.sort((a, b) => b.tir - a.tir);

    // Candidatos Renta Mixta / FCI: reforzar el que menos peso relativo tiene
    const candRM = [];
    for (let i = 1; i < posData.length; i++) {
      if (String(posData[i][23] || '') !== 'Renta Mixta') continue;
      const ticker = String(posData[i][0] || '').trim();
      const valorUSD = parseFloat(posData[i][6]) || 0;
      if (!ticker) continue;
      candRM.push({ ticker, valorUSD, motivo: 'Menor peso relativo entre tus FCI' });
    }
    candRM.sort((a, b) => a.valorUSD - b.valorUSD);

    // Presupuesto por clase: prioriza la(s) clase(s) más lejos de su
    // target; si ninguna está por debajo, reparte según los pesos target.
    // v3.41: antes el gap se calculaba sobre las 3 clases sin mirar si
    // había candidatos reales — si no tenías ninguna posición de Renta
    // Mixta/FCI, pctRM=0 y el gap de esa clase (su target completo) se
    // comía la mayor parte del presupuesto para una lista de candidatos
    // vacía (_repartir no propone tickers nuevos a propósito), y esa
    // porción quedaba "sin asignar" en vez de repartirse entre RV/RF que
    // sí tenían dónde sugerir. Ahora el gap de una clase sin candidatos
    // no entra en el reparto — solo compiten las clases que tienen al
    // menos un candidato.
    const clasesPresupuesto = [
      { candidatos: candRV, gap: Math.max(0, config.targetRV - pctRV), target: config.targetRV },
      { candidatos: candRF, gap: Math.max(0, config.targetRF - pctRF), target: config.targetRF },
      { candidatos: candRM, gap: Math.max(0, config.targetRM - pctRM), target: config.targetRM },
    ];
    const conCandidatos   = clasesPresupuesto.filter(c => c.candidatos.length > 0);
    const gapTotalDisp    = conCandidatos.reduce((s, c) => s + c.gap, 0);
    const targetTotalDisp = conCandidatos.reduce((s, c) => s + c.target, 0);
    conCandidatos.forEach(c => {
      c.peso = gapTotalDisp > 0.001 ? c.gap / gapTotalDisp
             : (targetTotalDisp > 0 ? c.target / targetTotalDisp : 1 / conCandidatos.length);
    });
    const [pRV, pRF, pRM] = clasesPresupuesto.map(c => c.peso || 0);

    const { sugerencias: sugRV } = _repartir(candRV, totalDisponible * pRV);
    const { sugerencias: sugRF } = _repartir(candRF, totalDisponible * pRF);
    const { sugerencias: sugRM } = _repartir(candRM, totalDisponible * pRM);

    const todas = [...sugRV, ...sugRF, ...sugRM];
    if (todas.length === 0) {
      fila(f, [
        'Sin candidatos entre tus posiciones actuales con los datos disponibles ' +
        '(revisá si tenés Precio Prom y Precio Actual en Renta Variable, o TIR en Renta Fija).',
        '', '', ''
      ], C.GRIS);
      f++;
    } else {
      todas.forEach(s => {
        const clase = sugRV.includes(s) ? 'Renta Variable' : sugRF.includes(s) ? 'Renta Fija' : 'Renta Mixta';
        fila(f, [s.ticker, clase, s.motivo, 'USD ' + s.monto.toFixed(2)], C.VERDE);
        f++;
      });

      const totalSugerido = todas.reduce((sum, s) => sum + s.monto, 0);
      const sinAsignar = totalDisponible - totalSugerido;
      let notaSinAsignar = '';
      if (sinAsignar > 1) {
        notaSinAsignar = ` · Sin asignar: USD ${sinAsignar.toFixed(2)} — ` +
          'por límite de concentración, o porque no tenés posición existente en esa clase ' +
          '(esta sugerencia no propone tickers nuevos a propósito)';
      }
      sheet.getRange(f, 1, 1, 4).merge()
        .setValue(`Total sugerido: USD ${totalSugerido.toFixed(2)} de USD ${totalDisponible.toFixed(2)} disponibles${notaSinAsignar}`)
        .setFontWeight('bold').setWrap(true);
      f++;
    }
  }

  f++;

  // ════════════════════════════════════════════════════════════
  // SECCIÓN 3 — CONCENTRACIÓN DE RIESGO
  // ════════════════════════════════════════════════════════════
  tit(f, '  ⚠️  CONCENTRACIÓN DE RIESGO');
  f++;

  sheet.getRange(f, 1, 1, 4).setValues([[
    'Posición / Grupo', 'Tipo', '% del Portfolio', 'Estado'
  ]]);
  subtit(f, 4);
  f++;

  const posicionesRiesgo = [];
  const porTipoActivo    = {};
  const porEmisor        = {};
  let   sinClasificarUSD = 0;

  for (let i = 1; i < posData.length; i++) {
    const ticker = String(posData[i][0] || '').trim();
    if (!ticker) continue;
    const valorUSD = parseFloat(posData[i][6])  || 0; // col G
    const pct      = parseFloat(posData[i][13]) || 0; // col N — % Portfolio
    const clase    = String(posData[i][23] || '').trim(); // col X (oculta)
    const tipo     = String(posData[i][24] || '').trim() || 'Sin Tipo'; // col Y (oculta)
    const emisor   = String(posData[i][25] || '').trim(); // col Z (oculta)

    posicionesRiesgo.push({ ticker, pct });
    porTipoActivo[tipo] = (porTipoActivo[tipo] || 0) + valorUSD;
    if (emisor) porEmisor[emisor] = (porEmisor[emisor] || 0) + valorUSD;
    if (!clase) sinClasificarUSD += valorUSD;
  }

  const totalPosicionesUSD = Object.values(porTipoActivo).reduce((s, v) => s + v, 0);

  if (posicionesRiesgo.length === 0) {
    fila(f, ['Sin posiciones abiertas', '', '', ''], C.GRIS);
    f++;
  } else {
    // Top 5 posiciones individuales por concentración
    posicionesRiesgo.sort((a, b) => b.pct - a.pct);
    posicionesRiesgo.slice(0, 5).forEach(p => {
      const estado = p.pct >= config.tickerAlerta  ? '🔴 Muy concentrado'
                   : p.pct >= config.tickerRevisar ? '🟡 Revisar'
                   : '✅ OK';
      const color  = p.pct >= config.tickerAlerta  ? C.ROJO
                   : p.pct >= config.tickerRevisar ? C.AMARILLO
                   : C.VERDE;
      fila(f, [p.ticker, 'Posición individual', (p.pct * 100).toFixed(1) + '%', estado], color);
      f++;
    });

    // Concentración por emisor (ONs/Bonos del mismo emisor, cruzando toda la cartera)
    Object.entries(porEmisor).forEach(([emisor, valor]) => {
      const pct = totalPosicionesUSD > 0 ? valor / totalPosicionesUSD : 0;
      if (pct < config.tickerRevisar) return;
      const estado = pct >= config.emisorAlerta ? '🔴 Muy concentrado' : '🟡 Revisar';
      const color  = pct >= config.emisorAlerta ? C.ROJO : C.AMARILLO;
      fila(f, [emisor, 'Emisor (ON/Bono)', (pct * 100).toFixed(1) + '%', estado], color);
      f++;
    });

    // Posiciones sin clasificar en Equivalencias — riesgo "punto ciego"
    if (sinClasificarUSD > 0) {
      const pct = totalPosicionesUSD > 0 ? sinClasificarUSD / totalPosicionesUSD : 0;
      fila(f, [
        '⚠️ Sin clasificar en Equivalencias', 'Ver hoja Equivalencias',
        (pct * 100).toFixed(1) + '%', '🔴 Completar'
      ], C.ROJO);
      f++;
    }
  }

  f++;

  // Distribución por tipo de activo (informativa, para diversificar más allá de RV/RF)
  sheet.getRange(f, 1, 1, 3).setValues([['Tipo de Activo', '% del Portfolio', 'Valor USD']]);
  subtit(f, 3);
  f++;
  Object.entries(porTipoActivo)
    .sort((a, b) => b[1] - a[1])
    .forEach(([tipo, valor]) => {
      const pct = totalPosicionesUSD > 0 ? valor / totalPosicionesUSD : 0;
      fila(f, [tipo, (pct * 100).toFixed(1) + '%', 'USD ' + valor.toFixed(2)], C.BLANCO);
      f++;
    });

  f++;

  // ════════════════════════════════════════════════════════════
  // SECCIÓN 4 — REENTRADA (-10% desde última operación)
  // ════════════════════════════════════════════════════════════
  tit(f, '  🎯  OPORTUNIDADES DE REENTRADA — Renta Variable  (−10% desde última operación)');
  f++;

  sheet.getRange(f, 1, 1, 5).setValues([[
    'Ticker', 'Última Operación', 'Precio Ref. (USD)', 'Precio Actual (USD)', 'Variación'
  ]]);
  subtit(f, 5);
  f++;

  // Reutiliza los movimientos ya normalizados (con tickerBase y precioUSD
  // resueltos) en vez de re-parsear la hoja cruda con columnas que no existen.
  // El precio actual se toma de Posiciones (col E, ya calculado por
  // calcularPosiciones) en lugar de volver a golpear la API: cero requests
  // extra y consistente con lo que ya muestran las demás secciones del Radar.
  const movs          = procesarMovimientos();
  const precioActualMap = {}; // tickerBase -> precioUSD (desde Posiciones)
  for (let i = 1; i < posData.length; i++) {
    const ticker = String(posData[i][0] || '').trim();
    const precio = parseFloat(posData[i][4]) || 0; // col E — Precio USD
    if (ticker && precio > 0) precioActualMap[ticker] = precio;
  }

  // Tickers con cantidad IOL ≠ cantidad calculada (col AE, índice 30):
  // señal de split/canje que Movimientos no capturó. Comparar el precio
  // histórico contra el precio actual para ESOS tickers da variaciones
  // falsas (no son una oportunidad real), así que se excluyen de la lista
  // y se avisan aparte en vez de mezclarlos con oportunidades genuinas.
  const tickersRevisar = new Set();
  for (let i = 1; i < posData.length; i++) {
    const ticker  = String(posData[i][0] || '').trim();
    const clase   = String(posData[i][23] || ''); // col X
    const alerta  = String(posData[i][30] || ''); // col AE
    // Solo importa acá si es Renta Variable — el resto de las clases ya
    // queda afuera de Reentrada por el filtro de clase, no por esto.
    if (ticker && clase === 'Renta Variable' && alerta.includes('⚠️')) {
      tickersRevisar.add(ticker);
    }
  }

  // Splits detectados a partir de acreditaciones de títulos sin efectivo
  // (ver _calcularSplitsPorTicker) — para llevar el precio de la última
  // operación a equivalente "post-split" antes de comparar contra el
  // precio actual.
  const splitsPorTicker = _calcularSplitsPorTicker(movs);

  // Solo Renta Variable: en Renta Fija/ONs el precio baja por amortización
  // de capital (parcial o total, según cronograma) a medida que se acerca
  // el vencimiento — no es una señal de "está barato", es descuento normal
  // del valor nominal remanente. Para eso ya está la sección de Alertas
  // Renta Fija más abajo, que compara TIR (sí tiene sentido para bonos).
  const ultimaOp = {}; // tickerBase -> { fecha, fechaStr, precioUSD, tipo }
  movs.forEach(m => {
    if (!['COMPRA', 'VENTA'].includes(m.tipo)) return;
    if (!m.tickerBase) return;
    if (m.clase !== 'Renta Variable') return;
    const cantAbs = Math.abs(m.cantidad);
    const precioUSD = m.precioUSD || (cantAbs > 0 ? Math.abs(m.montoUSD) / cantAbs : 0);
    if (!precioUSD) return;

    const fecha    = new Date(m.fecha + 'T12:00:00Z');
    const existing = ultimaOp[m.tickerBase];
    if (!existing || fecha > existing.fecha) {
      ultimaOp[m.tickerBase] = { fecha, fechaStr: m.fecha, precioUSD, tipo: m.tipo };
    }
  });

  const reentradas = [];
  Object.entries(ultimaOp).forEach(([tickerBase, op]) => {
    if (tickersRevisar.has(tickerBase)) return; // posible split/canje sin detectar → no comparar

    const precioActual = precioActualMap[tickerBase] || 0;
    if (!precioActual) return;

    // Ajustar el precio de referencia por los splits ocurridos DESPUÉS de
    // esa operación — si no, un split infla artificialmente la caída.
    const factorSplit = _factorSplitDesde(splitsPorTicker, tickerBase, op.fechaStr);
    const precioRefAjustado = op.precioUSD / factorSplit;

    const variacion = (precioActual - precioRefAjustado) / precioRefAjustado;
    if (variacion <= -0.10) {
      reentradas.push({
        ticker: tickerBase,
        factorSplit,
        fechaOp: _fmtFecha(op.fecha),
        precioRef: precioRefAjustado,
        precioActual,
        variacion,
        // Una caída >40% en un solo nombre entre dos operaciones propias es
        // rara — más probable un split/evento corporativo no detectado por
        // cantidad (p.ej. si la posición ya se cerró y no queda en
        // Posiciones para cruzar). Se muestra pero marcada para chequear.
        sospechosa: variacion <= -0.40,
        tipo: op.tipo
      });
    }
  });

  if (reentradas.length === 0 && tickersRevisar.size === 0) {
    fila(f, ['Sin oportunidades de reentrada por ahora', '', '', '', ''], C.GRIS);
    f++;
  } else {
    reentradas.sort((a, b) => a.variacion - b.variacion);
    reentradas.forEach(r => {
      const signo = r.variacion >= 0 ? '+' : '';
      const variacionTxt = signo + (r.variacion * 100).toFixed(1) + '%'
        + (r.sospechosa ? ' ⚠️ verificar split' : '');
      const opTxt = r.tipo + ' ' + r.fechaOp
        + (r.factorSplit > 1.001 ? ` (ajustado x${r.factorSplit.toFixed(2)} por split)` : '');
      fila(f, [
        r.ticker,
        opTxt,
        'USD ' + r.precioRef.toFixed(2),
        'USD ' + r.precioActual.toFixed(2),
        variacionTxt
      ], r.sospechosa ? C.AMARILLO : C.VERDE);
      f++;
    });
    if (reentradas.length === 0) {
      fila(f, ['Sin oportunidades de reentrada por ahora', '', '', '', ''], C.GRIS);
      f++;
    }
  }

  if (tickersRevisar.size > 0) {
    fila(f, [
      `⚠️ ${tickersRevisar.size} ticker(s) excluidos por posible split/canje: ` +
        [...tickersRevisar].join(', '),
      'Ver columna "⚠️ Revisar Split/Canje" en Posiciones', '', '', ''
    ], C.AMARILLO);
    f++;
  }

  f++;

  // ════════════════════════════════════════════════════════════
  // SECCIÓN 5 — ARBITRAJE ARS/USD
  // ════════════════════════════════════════════════════════════
  tit(f, '  💱  ARBITRAJE ARS / USD  (prima o descuento > 1,5%)');
  f++;

  sheet.getRange(f, 1, 1, 5).setValues([[
    'Ticker', 'Precio ARS / MEP', 'Precio USD directo', 'Prima/Descuento', 'Conviene'
  ]]);
  subtit(f, 5);
  f++;

  // Cols: A=ticker, E=precioUSD, F=precioARS, T=conviene, X=clase
  const arbitrajes = [];
  const mepActual  = _getMEPActual();

  for (let i = 1; i < posData.length; i++) {
    const ticker  = String(posData[i][0] || '').trim();
    if (!ticker || ticker === 'LIQUIDEZ') continue;
    const precioUSD  = parseFloat(posData[i][4]) || 0;
    const precioARS  = parseFloat(posData[i][5]) || 0;
    const conviene   = String(posData[i][19] || '');    // col T (índice 19)
    const clase      = String(posData[i][23] || '');    // col X (índice 23)

    if (clase === 'Renta Mixta') continue;
    if (!precioUSD || !precioARS || mepActual <= 0) continue;

    const precioARSenUSD = precioARS / mepActual;
    // v3.41: antes se usaba la col S de Posiciones ("Prima/Desc %"), pero
    // esa columna es la prima del CEDEAR contra su teórico NYSE (E vs Q)
    // — una métrica distinta, y solo existe para CEDEARs con ratio y
    // ticker NYSE (de ahí que siempre salieran las mismas ~27 CEDEARs con
    // el mismo numerito: era en realidad el gap estructural MEP-vs-CCL
    // de esa fórmula, no un arbitraje ARS/USD real). Acá lo que
    // corresponde es la prima entre el MISMO ticker cotizado en pesos
    // (convertido por MEP) y en dólares — se calcula directo, igual que
    // ya hace la col T ("Conviene Operar") más abajo.
    const primaDesc = (precioARSenUSD - precioUSD) / precioUSD;
    if (Math.abs(primaDesc) < 0.015) continue;

    arbitrajes.push({
      ticker,
      precioARSenUSD,
      precioUSD,
      primaDesc,
      conviene
    });
  }

  if (arbitrajes.length === 0) {
    fila(f, ['Sin arbitrajes significativos por ahora', '', '', '', ''], C.GRIS);
    f++;
  } else {
    arbitrajes.sort((a, b) => Math.abs(b.primaDesc) - Math.abs(a.primaDesc));
    arbitrajes.forEach(a => {
      const color = a.primaDesc > 0 ? C.AMARILLO : C.VERDE;
      const signo = a.primaDesc >= 0 ? '+' : '';
      fila(f, [
        a.ticker,
        'USD ' + a.precioARSenUSD.toFixed(2),
        'USD ' + a.precioUSD.toFixed(2),
        signo + (a.primaDesc * 100).toFixed(1) + '%',
        a.conviene
      ], color);
      f++;
    });
  }

  f++;

  // ════════════════════════════════════════════════════════════
  // SECCIÓN 6 — ALERTAS RENTA FIJA (TIR < objetivo de Config)
  // ════════════════════════════════════════════════════════════
  const tirObjetivoPct = (config.tirRFObjetivo * 100).toFixed(0);
  tit(f, `  📉  ALERTAS RENTA FIJA  (TIR actual < ${tirObjetivoPct}%)`);
  f++;

  sheet.getRange(f, 1, 1, 4).setValues([[
    'Ticker', 'Nombre', 'TIR actual (tu posición)', 'Estado'
  ]]);
  subtit(f, 4);
  f++;

  // v3.41: antes pedía la TIR a /api/BCBA/Titulos/{ticker}/Cotizacion,
  // pero esa cotización de IOL no devuelve ningún campo de TIR/rendimiento
  // para ONs/Bonos — alertasRF quedaba siempre vacía, sección muerta. La
  // TIR money-weighted de cada posición ya se calcula en Posiciones
  // (col M, el mismo _xirr que usa Sugerencia de Inversión más arriba) —
  // se reutiliza esa en vez de pedirle a la API un dato que no expone.
  const alertasRF = [];
  for (let i = 1; i < posData.length; i++) {
    const clase = String(posData[i][23] || '');
    if (clase !== 'Renta Fija') continue;
    const ticker = String(posData[i][0] || '').trim();
    if (!ticker) continue;
    const nombre = String(posData[i][22] || '').trim() || ticker;
    const tir    = parseFloat(posData[i][12]);
    if (isNaN(tir)) continue;
    alertasRF.push({ ticker, nombre, tir });
  }

  if (alertasRF.length === 0) {
    fila(f, ['No hay posiciones de RF o TIR no disponible', '', '', ''], C.GRIS);
    f++;
  } else {
    alertasRF.sort((a, b) => a.tir - b.tir);
    alertasRF.forEach(r => {
      const bajo   = r.tir < config.tirRFObjetivo;
      const color  = bajo ? C.ROJO : C.VERDE;
      const estado = bajo ? '🔴 Por debajo del objetivo' : `✅ Supera ${tirObjetivoPct}%`;
      fila(f, [
        r.ticker,
        r.nombre,
        (r.tir * 100).toFixed(2) + '%',
        estado
      ], color);
      f++;
    });
  }

  f++;

  // ════════════════════════════════════════════════════════════
  // SECCIÓN 7 — COSTO DE OPORTUNIDAD VS. S&P 500 (pérdidas sostenidas en RV)
  // v3.48: a pedido explícito — no un flag genérico de "revisar", un
  // número concreto: qué perdiste contra el índice, en plata, con las
  // MISMAS fechas y montos que compraste de verdad (no solo la primera
  // compra — ver Detalle_Compras, columnas ocultas M-Q). Sirve para
  // decidir con un número en la mano, o para llevarle la pregunta
  // concreta a tu asesora.
  // ════════════════════════════════════════════════════════════
  tit(f, '  📉  COSTO DE OPORTUNIDAD VS. S&P 500 (pérdidas sostenidas en Renta Variable)');
  f++;

  sheet.getRange(f, 1, 1, 1).merge().setValue(
    'Posiciones con más de 6 meses y G/P No Realizado peor que -15% — comparado contra haber ' +
    'comprado S&P 500 en las mismas fechas y montos que tus compras/ventas reales de ese ticker ' +
    '(no incluye los dividendos propios del ticker ni del S&P 500 — comparación sobre precio).'
  ).setFontColor('#666666').setFontStyle('italic').setWrap(true);
  sheet.setRowHeight(f, 40);
  f++;

  sheet.getRange(f, 1, 1, 6).setValues([[
    'Ticker', 'Hace cuánto', 'G/P No Real. %', 'Costo Invertido', 'TIR real', 'TIR si hubiera sido S&P 500'
  ]]);
  subtit(f, 6);
  f++;

  // v3.49: usa BENCHMARK_RV (constante compartida con
  // _escribirDetalleCompras()) para que el criterio sea exactamente el
  // mismo en los dos lados — si no, Radar podría buscar el benchmark de
  // un ticker que nunca se calculó (o al revés).
  const candidatosOportunidad = [];
  for (let i = 1; i < posData.length; i++) {
    const clase = String(posData[i][23] || '');
    if (clase !== 'Renta Variable') continue;
    const ticker        = String(posData[i][0] || '').trim();
    const gpPct          = parseFloat(posData[i][8]);
    const primeraCompra = posData[i][27];
    const costo          = parseFloat(posData[i][2]) || 0;
    const tirReal        = parseFloat(posData[i][12]);
    if (!ticker || isNaN(gpPct) || gpPct > BENCHMARK_RV.UMBRAL_PERDIDA_SOSTENIDA) continue;
    if (!primeraCompra) continue;
    const meses = (new Date() - new Date(primeraCompra)) / (1000 * 60 * 60 * 24 * 30.44);
    if (meses < BENCHMARK_RV.MESES_MINIMOS_SOSTENIDA) continue;
    candidatosOportunidad.push({ ticker, gpPct, costo, tirReal, meses });
  }
  candidatosOportunidad.sort((a, b) => a.gpPct - b.gpPct);

  if (candidatosOportunidad.length === 0) {
    fila(f, [
      `Sin posiciones en pérdida sostenida (más de ${BENCHMARK_RV.MESES_MINIMOS_SOSTENIDA} meses, peor que ` +
      `${(BENCHMARK_RV.UMBRAL_PERDIDA_SOSTENIDA * 100).toFixed(0)}%) por ahora`,
      '', '', '', '', ''
    ], C.GRIS);
    f++;
  } else {
    candidatosOportunidad.forEach(c => {
      const años    = c.meses / 12;
      const haceStr = años >= 1 ? `${años.toFixed(1)} años` : `${Math.round(c.meses)} meses`;
      fila(f, [
        c.ticker, haceStr, '', 'USD ' + c.costo.toFixed(2),
        !isNaN(c.tirReal) ? (c.tirReal * 100).toFixed(2) + '%' : 'Sin datos',
        ''
      ], C.ROJO);
      sheet.getRange(f, 3).setValue(c.gpPct).setNumberFormat('0.0%');
      sheet.getRange(f, 6).setFormula(
        `=IFERROR(VLOOKUP("${c.ticker}|BENCH";Detalle_Compras!P:Q;2;0);"Sin datos")`
      );
      sheet.getRange(f, 6).setNumberFormat('0.00%');
      f++;
    });
  }

  // Timestamp
  f++;
  sheet.getRange(f, 1).setValue('Actualizado: ' + new Date().toLocaleString('es-AR'))
    .setFontStyle('italic').setFontColor('#6c757d');

  // Anchos de columna
  sheet.setColumnWidth(1, 120);
  sheet.setColumnWidth(2, 160);
  sheet.setColumnWidth(3, 160);
  sheet.setColumnWidth(4, 160);
  sheet.setColumnWidth(5, 180);
  sheet.setColumnWidth(6, 260);

  Logger.log('Radar generado correctamente.');
}