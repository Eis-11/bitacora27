// Sprint de habilidades para vacantes (12 dic 2026 – 16 ene 2027).
// Reescribe en data/plan_diario.js los días desde SPRINT_START con un temario basado en lo que piden
// las vacantes abiertas (data/vacantes.js): desarrollo C#/.NET, datos (SQL, Python, Power BI),
// soporte/redes, IA/automatización, QA, nube e inglés.
// Conserva de cada día los bloques de algoritmo, inglés, IA, certificación, cierre y los trámites de residencia;
// reemplaza título, objetivo, entregable y el bloque de programación, y agrega una tarea de postulación ligada
// a la habilidad del día.
//
// Uso:  node tools/sprint_vacantes.mjs            (después de tools/gen_plan.mjs si regeneras el plan)
// Es idempotente: se puede correr varias veces.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const FILE = fileURLToPath(new URL("../data/plan_diario.js", import.meta.url));
export const SPRINT_START = "2026-12-12";

const I = (t, min, como) => ({ t, min, ...(como ? { como } : {}) });
// skills: nombres de window.SKILLS (js/skills.js) para enlazar con las vacantes que los piden.
const D = (title, objective, deliverable, skills, items, links = [], ok = [], light = false) => ({ title, objective, deliverable, skills, items, links, ok, light });

const ML = "https://learn.microsoft.com/es-es";
export const SPRINT = {
  // ───────── Semana 1 · Backend .NET + SQL (82 vacantes de desarrollo, 28 piden SQL) ─────────
  "2026-12-12": D("Arranque del sprint: SQL de entrevista con datos reales",
    "Practicar las consultas SQL que piden las vacantes usando tu propio dataset de vacantes.",
    "Repositorio `mercado-practicas-ti` con `vacantes.db` y `consultas.sql` (10 consultas comentadas).",
    ["SQL"],
    [I("Exporta el dataset desde la página: Vacantes → Exportar CSV. Crea el repo `mercado-practicas-ti` y guarda el archivo en `data/vacantes.csv`.", 15,
        "Crea el repo en GitHub con README vacío. El CSV trae empresa, puesto, región, modalidad, pago mensual, categoría y habilidades."),
      I("Carga el CSV en SQLite y escribe 10 consultas: conteos por región y categoría, promedio de pago, top 10 mejor pagadas, % remotas, empresas con más de 1 vacante.", 70,
        "En DB Browser for SQLite: Archivo → Importar → Tabla desde CSV. Usa `GROUP BY`, `HAVING`, `ORDER BY ... DESC LIMIT 10`, `AVG(pago_mes)` y `CASE WHEN` para agrupar rangos de pago. Guarda cada consulta en `consultas.sql` con un comentario que explique qué responde."),
      I("Escribe 3 conclusiones en el README («¿dónde pagan más?», «¿qué habilidad aparece más?») y haz commit.", 25)],
    ["https://sqlbolt.com/", "https://sqlitebrowser.org/", "https://www.w3schools.com/sql/sql_groupby.asp"],
    ["10 consultas que corren sin error.", "Sabes explicar la diferencia entre `WHERE` y `HAVING`."]),
  "2026-12-14": D("API REST con ASP.NET Core: proyecto, GET y POST",
    "Crear la API del inventario y entender controladores, rutas y códigos HTTP.",
    "Repo `inventario-api` con endpoints GET y POST que responden en Swagger.",
    ["C#/.NET"],
    [I("Crea el proyecto con `dotnet new webapi -n InventarioApi --use-controllers` y ejecútalo; abre Swagger.", 20,
        "Corre `dotnet run` y abre la URL `/swagger`. Borra el ejemplo WeatherForecast."),
      I("Crea el modelo `Producto` (Id, Nombre, Precio, Stock) y un `ProductosController` con lista en memoria: `GET /api/productos`, `GET /api/productos/{id}` y `POST`.", 65,
        "Devuelve `Ok(...)`, `NotFound()` y `CreatedAtAction(...)`. Usa `[ApiController]` para que valide el modelo solo."),
      I("Prueba los 3 endpoints en Swagger y documenta en el README los códigos que devuelve cada uno.", 25)],
    [`${ML}/aspnet/core/tutorials/first-web-api`, "https://developer.mozilla.org/es/docs/Web/HTTP/Status"],
    ["GET devuelve 200 y 404; POST devuelve 201 con la ruta del recurso.", "Puedes explicar qué hace `[ApiController]`."]),
  "2026-12-15": D("PUT, DELETE, validación y Swagger",
    "Completar el CRUD y validar entradas como en un proyecto real.",
    "CRUD completo con validaciones y respuestas 400 claras.",
    ["C#/.NET", "Testing/QA"],
    [I("Agrega `PUT /api/productos/{id}` y `DELETE /api/productos/{id}` con 204, 400 y 404.", 45),
      I("Valida con Data Annotations: `[Required]`, `[StringLength(80)]`, `[Range(0, 999999)]` en precio y stock.", 35,
        "Envía un JSON inválido desde Swagger y confirma que responde 400 con el detalle del error."),
      I("Agrega comentarios XML para que Swagger muestre la descripción de cada endpoint.", 30,
        "En el `.csproj` activa `<GenerateDocumentationFile>true</GenerateDocumentationFile>` y configura `IncludeXmlComments` en `AddSwaggerGen`.")],
    [`${ML}/aspnet/core/mvc/models/validation`, `${ML}/aspnet/core/tutorials/getting-started-with-swashbuckle`],
    ["Los 5 endpoints funcionan y responden con el código correcto.", "Un producto sin nombre responde 400."]),
  "2026-12-16": D("Entity Framework Core: DbContext y migraciones",
    "Persistir los productos en una base de datos real.",
    "API guardando en SQLite o SQL Server con la primera migración aplicada.",
    ["C#/.NET", "SQL"],
    [I("Instala `Microsoft.EntityFrameworkCore.Sqlite` (o `.SqlServer`) y `.Design`; crea `AppDbContext` con `DbSet<Producto>`.", 35),
      I("Registra el contexto en `Program.cs` con la cadena de conexión en `appsettings.json` y crea la migración inicial.", 40,
        "`dotnet tool install --global dotnet-ef`, luego `dotnet ef migrations add Inicial` y `dotnet ef database update`."),
      I("Cambia el controlador para usar el `DbContext` en vez de la lista en memoria (async/await).", 35)],
    [`${ML}/ef/core/get-started/overview/first-app`, `${ML}/ef/core/managing-schemas/migrations/`],
    ["Reinicias la API y los datos siguen ahí.", "Sabes qué es una migración y por qué no se edita la BD a mano."]),
  "2026-12-17": D("LINQ, consultas y manejo de errores",
    "Escribir consultas con LINQ y responder errores de forma consistente.",
    "Endpoints de búsqueda y filtros con LINQ + middleware de errores.",
    ["C#/.NET", "SQL"],
    [I("Agrega `GET /api/productos?buscar=&min=&max=&orden=` usando `Where`, `OrderBy` y paginación con `Skip/Take`.", 50),
      I("Agrega la entidad `Categoria` (relación 1 a muchos) con su migración e incluye la categoría con `Include`.", 35),
      I("Maneja errores globales con `app.UseExceptionHandler` y `ProblemDetails`.", 25)],
    [`${ML}/dotnet/csharp/linq/`, `${ML}/aspnet/core/web-api/handle-errors`],
    ["Filtros y paginación funcionan juntos.", "Ningún error devuelve una página HTML: todos son JSON."]),
  "2026-12-18": D("Pruebas: xUnit y colección de Postman",
    "Probar tu API como lo pide un puesto de QA o de desarrollo.",
    "Proyecto de pruebas con 8+ tests y colección de Postman exportada en el repo.",
    ["Testing/QA", "C#/.NET"],
    [I("Crea `InventarioApi.Tests` con `dotnet new xunit` y escribe 5 pruebas unitarias de la lógica (validaciones, cálculo de valor de inventario).", 50),
      I("En Postman crea una colección con los 5 endpoints y agrega *tests* (`pm.test`) que revisen código y forma del JSON.", 40,
        "Ejemplo: `pm.test('201 creado', () => pm.response.to.have.status(201));`. Exporta la colección a `docs/postman.json`."),
      I("Escribe un *bug report* de un error real que encuentres (pasos, esperado, obtenido, evidencia).", 20)],
    [`${ML}/dotnet/core/testing/unit-testing-with-dotnet-test`, "https://learning.postman.com/docs/writing-scripts/test-scripts/"],
    ["`dotnet test` pasa en verde.", "La colección corre completa con el Collection Runner."]),
  "2026-12-19": D("Python + pandas: analiza el mercado de prácticas",
    "Limpiar y analizar datos con pandas, la habilidad más pedida en vacantes de datos.",
    "Notebook `analisis.ipynb` con 6 gráficas y conclusiones.",
    ["Python", "SQL"],
    [I("Crea un entorno (`python -m venv .venv`), instala `pandas matplotlib jupyter` y carga `data/vacantes.csv`.", 20),
      I("Limpia: tipos, nulos en pago, normaliza región y modalidad; calcula pago mediano por categoría y región con `groupby`.", 50,
        "Usa `df.info()`, `df['pago_mes'].describe()`, `df.groupby('categoria')['pago_mes'].median().sort_values()`."),
      I("Haz 6 gráficas (barras por región, histograma de pago, top habilidades) y escribe una conclusión debajo de cada una.", 40)],
    ["https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html", "https://matplotlib.org/stable/tutorials/pyplot.html"],
    ["El notebook corre de principio a fin sin errores.", "Puedes explicar qué hace `groupby` + `agg`."]),

  // ───────── Semana 2 · Datos y BI (61 vacantes de datos) + frontend ─────────
  "2026-12-21": D("Power BI 1: importar, modelar y medidas DAX",
    "Construir un modelo de datos y medidas como en las vacantes de BI.",
    "Archivo `mercado.pbix` con modelo y 5 medidas DAX.",
    ["Power BI", "Excel"],
    [I("Instala Power BI Desktop, importa `vacantes.csv` y limpia tipos en Power Query (pago como número, fecha como fecha).", 35),
      I("Crea una tabla calendario y una tabla de habilidades (una fila por vacante-habilidad) y relaciónalas.", 35,
        "En Power Query: columna Habilidades → Dividir columna por delimitador → en filas. Relación 1 a muchos con la tabla de vacantes."),
      I("Escribe 5 medidas: `Vacantes`, `Pago promedio`, `Pago mediano`, `% remotas`, `Vacantes con pago publicado`.", 40,
        "Ejemplo: `Pago promedio = AVERAGE(vacantes[pago_mes])`; `% remotas = DIVIDE(CALCULATE([Vacantes], vacantes[remota] = TRUE()), [Vacantes])`.")],
    [`${ML}/power-bi/fundamentals/desktop-getting-started`, `${ML}/dax/`],
    ["Las medidas cambian al filtrar por región.", "Sabes la diferencia entre columna calculada y medida."]),
  "2026-12-22": D("Power BI 2: dashboard «Mercado de prácticas TI»",
    "Diseñar un dashboard claro y publicarlo en tu portafolio.",
    "Dashboard de 1 página + capturas y PDF en el repo `mercado-practicas-ti`.",
    ["Power BI"],
    [I("Diseña 1 página: 4 tarjetas KPI, barras por región, pago por categoría, top habilidades y segmentadores.", 60),
      I("Agrega un tooltip personalizado y ordena los visuales para que se lean de izquierda a derecha.", 25),
      I("Exporta a PDF, toma capturas y actualiza el README con hallazgos (lo vas a contar en entrevistas).", 25)],
    [`${ML}/power-bi/create-reports/`, "https://learn.microsoft.com/es-es/training/powerplatform/power-bi"],
    ["Alguien que no sabe del tema entiende el dashboard en 30 s.", "El README tiene capturas y 3 hallazgos."]),
  "2026-12-23": D("Frontend: consume tu API con JavaScript",
    "Conectar una interfaz web con tu API (lo que hace un full stack junior).",
    "Página que lista, crea y borra productos llamando a la API.",
    ["JavaScript", "C#/.NET"],
    [I("Habilita CORS en la API para `http://localhost:5500` (o el puerto de tu Live Server).", 20, "`builder.Services.AddCors(...)` y `app.UseCors(...)` antes de `MapControllers`."),
      I("Haz `index.html` + `app.js` que pinten la lista con `fetch` y un formulario que haga POST.", 60),
      I("Agrega borrar con confirmación y muestra estados de carga y error.", 30)],
    ["https://developer.mozilla.org/es/docs/Web/API/Fetch_API/Using_Fetch", `${ML}/aspnet/core/security/cors`],
    ["Crear y borrar se ven sin recargar la página.", "Si la API está apagada se ve un mensaje claro."]),
  "2026-12-24": D("Git profesional (sesión ligera)",
    "Trabajar con ramas y pull requests como en un equipo.",
    "Un PR mergeado en tu repo con descripción y checklist.",
    ["Git"],
    [I("Crea la rama `feature/filtros-frontend`, haz 2 commits con mensajes claros y abre un PR contra `main`.", 35),
      I("Escribe la descripción del PR (qué, por qué, cómo probar) y haz el merge.", 25)],
    ["https://learngitbranching.js.org/?locale=es_AR", "https://docs.github.com/es/get-started/using-github/github-flow"],
    ["Tu repo muestra al menos 1 PR cerrado."], true),
  "2026-12-25": D("Navidad: descanso",
    "Descansar. Si quieres, repasa 20 minutos.",
    "",
    [],
    [I("Opcional: repasa en voz alta qué aprendiste esta semana (API, SQL, Power BI).", 20)],
    [], [], true),
  "2026-12-26": D("Soporte TI 1: redes, Windows y tickets",
    "Dominar lo básico que piden las 41 vacantes de soporte e infraestructura.",
    "Documento `soporte/redes.md` con tu diagnóstico de red y 5 tickets resueltos.",
    ["Soporte/Redes"],
    [I("Estudia IP, máscara, gateway, DNS y DHCP; practica `ipconfig /all`, `ping`, `tracert`, `nslookup` en tu PC.", 40,
        "Anota qué hace cada comando y qué significa cada dato de `ipconfig /all`."),
      I("Haz el laboratorio: «no hay internet» → revisa cable/Wi-Fi, IP, gateway, DNS. Escribe el árbol de diagnóstico.", 35),
      I("Simula 5 tickets de mesa de ayuda (impresora, contraseña, correo, VPN, equipo lento) con causa, solución y tiempo.", 35)],
    ["https://www.netacad.com/courses/networking-basics", "https://www.coursera.org/professional-certificates/google-it-support"],
    ["Explicas qué hace DHCP y DNS en 1 minuto.", "Tienes un árbol de diagnóstico de red escrito."]),

  // ───────── Semana 3 · QA, Docker, nube, seguridad y automatización ─────────
  "2026-12-28": D("Soporte TI 2: PowerShell, cuentas y directorio",
    "Automatizar tareas de soporte y entender cuentas de usuario corporativas.",
    "Carpeta `soporte/scripts` con 3 scripts de PowerShell documentados.",
    ["Soporte/Redes", "IA/Automatización"],
    [I("Aprende lo básico de PowerShell: `Get-Help`, `Get-Process`, `Get-Service`, tuberías y `Where-Object`.", 35),
      I("Escribe 3 scripts: inventario del equipo a CSV, limpiar temporales con confirmación y revisar espacio en disco.", 50,
        "Usa `Get-CimInstance Win32_ComputerSystem`, `Export-Csv` y `Get-PSDrive`. Pon comentarios de ayuda al inicio de cada script."),
      I("Lee qué es Active Directory / Entra ID (usuarios, grupos, políticas) y escribe un resumen de media página.", 25)],
    [`${ML}/powershell/scripting/learn/ps101/00-introduction`, `${ML}/entra/fundamentals/whatis`],
    ["Los 3 scripts corren en tu PC.", "Sabes para qué sirve un grupo de seguridad."]),
  "2026-12-29": D("QA automation: pruebas E2E con Playwright",
    "Automatizar pruebas de una interfaz web (vacantes de QA y tester).",
    "Carpeta `e2e/` con 5 pruebas de Playwright que pasan.",
    ["Testing/QA", "JavaScript"],
    [I("Instala Playwright en tu frontend (`npm init playwright@latest`) y corre el ejemplo.", 25),
      I("Escribe 5 pruebas: carga la lista, crea producto, valida error, borra producto y filtra.", 60,
        "Usa `page.getByRole`, `page.getByLabel` y `expect(...).toBeVisible()`. Evita selectores frágiles por clase CSS."),
      I("Genera el reporte HTML (`npx playwright show-report`) y agrega una captura al README.", 25)],
    ["https://playwright.dev/docs/intro", "https://playwright.dev/docs/locators"],
    ["`npx playwright test` pasa en verde.", "Sabes diferenciar prueba unitaria, de integración y E2E."]),
  "2026-12-30": D("Docker: API + base de datos con Compose",
    "Empaquetar tu sistema como lo piden las vacantes de cloud/DevOps y Softtek.",
    "`Dockerfile` y `docker-compose.yml` que levantan API + base de datos con un comando.",
    ["Docker", "Cloud (AWS/Azure)"],
    [I("Instala Docker Desktop y escribe el `Dockerfile` multi-etapa de la API.", 40),
      I("Crea `docker-compose.yml` con la API y SQL Server (o PostgreSQL) con volumen para los datos.", 45,
        "Pasa la cadena de conexión por variable de entorno, no la dejes en el código."),
      I("Documenta en el README: `docker compose up` y cómo probarlo.", 25)],
    ["https://docs.docker.com/get-started/", "https://docs.docker.com/compose/gettingstarted/"],
    ["Con `docker compose up` todo funciona en una máquina limpia.", "Explicas la diferencia entre imagen y contenedor."]),
  "2026-12-31": D("Ciberseguridad básica aplicada (sesión ligera)",
    "Revisar tu API con el OWASP Top 10.",
    "Archivo `docs/seguridad.md` con 5 riesgos revisados.",
    ["Ciberseguridad"],
    [I("Lee el OWASP Top 10 y elige 5 que apliquen a tu API (inyección, control de acceso, configuración, secretos, registro).", 35),
      I("Revisa tu código contra esos 5 y anota qué ya cumples y qué falta.", 25)],
    ["https://owasp.org/www-project-top-ten/"],
    ["Ningún secreto (contraseñas, cadenas) está en el repo."], true),
  "2027-01-01": D("Año nuevo: descanso",
    "Descansar.",
    "",
    [],
    [I("Opcional: escribe tus 3 metas para la residencia.", 15)],
    [], [], true),
  "2027-01-02": D("Automatización con Python: reporte de vacantes",
    "Automatizar una tarea repetitiva de punta a punta (34 vacantes de IA/automatización).",
    "Script `reporte.py` que genera un Excel con resumen y gráficas.",
    ["Python", "IA/Automatización", "Excel"],
    [I("Escribe `reporte.py` que lea el CSV, calcule resúmenes y los guarde en `reporte.xlsx` con varias hojas.", 50,
        "Usa `pandas` + `df.to_excel(writer, sheet_name=...)` con `pd.ExcelWriter`. Agrega una hoja «Top pagadas»."),
      I("Agrega argumentos de línea de comandos (`argparse`): región y categoría opcionales.", 30),
      I("Agrega registro (`logging`), manejo de errores y un README con ejemplo de uso.", 30)],
    ["https://automatetheboringstuff.com/", "https://pandas.pydata.org/docs/user_guide/io.html#excel-files"],
    ["`python reporte.py --region CDMX` genera el Excel.", "Si el CSV no existe, el error es claro."]),

  // ───────── Semana 4 · IA, nube, Java, seguridad y Power Platform ─────────
  "2027-01-04": D("IA aplicada: clasificar vacantes con un LLM",
    "Usar una API de IA de forma confiable (validación, costos, privacidad).",
    "Script `clasificar.py` que etiqueta 20 vacantes y compara contra tus reglas.",
    ["IA/Automatización", "Python"],
    [I("Crea una cuenta de desarrollador en un proveedor de IA (por ejemplo, la API de Claude) y guarda la clave en una variable de entorno, nunca en el código.", 20),
      I("Pide al modelo que devuelva JSON con `categoria` y `habilidades` para 20 vacantes; valida el JSON y reintenta si falla.", 60,
        "Da instrucciones claras, ejemplos y el formato exacto. Valida con `json.loads` y revisa que la categoría esté en tu lista permitida."),
      I("Compara contra tu clasificación por reglas: % de coincidencia y 3 errores interesantes. Anótalo en el README.", 30)],
    ["https://docs.anthropic.com/en/docs/get-started", "https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview"],
    ["La clave no aparece en el repo.", "Sabes explicar por qué validas la salida del modelo."]),
  "2027-01-05": D("Nube: despliega tu API",
    "Publicar la API en internet y entender los conceptos de AZ-900.",
    "URL pública de la API + sección «Despliegue» en el README.",
    ["Cloud (AWS/Azure)", "C#/.NET"],
    [I("Crea una cuenta gratuita de Azure for Students (o Render) y despliega la API.", 50,
        "Azure App Service: `az webapp up` o desde VS Code con la extensión de Azure. Configura la cadena de conexión como variable de entorno."),
      I("Repasa los conceptos de AZ-900: IaaS/PaaS/SaaS, regiones, alta disponibilidad y modelo de costos.", 35),
      I("Prueba la URL pública con tu colección de Postman y ponla en tu CV.", 25)],
    [`${ML}/azure/app-service/quickstart-dotnetcore`, `${ML}/credentials/certifications/azure-fundamentals/`],
    ["La API responde desde internet.", "Explicas PaaS con tu propio ejemplo."]),
  "2027-01-06": D("Java para quien ya sabe C#",
    "Leer y escribir Java básico (9 vacantes lo piden, incluidas Tanger y Afirme).",
    "Mini API de Spring Boot con `GET /api/saludo` y `GET /api/productos`.",
    ["Java"],
    [I("Instala JDK 21 y compara sintaxis C# vs Java: clases, listas, `String`, excepciones y paquetes.", 35),
      I("Genera un proyecto en Spring Initializr (Web) y crea un `@RestController` con 2 endpoints.", 55),
      I("Escribe en el README 5 diferencias entre .NET y Spring que notaste.", 20)],
    ["https://spring.io/guides/gs/rest-service", "https://dev.java/learn/"],
    ["`./mvnw spring-boot:run` levanta la API.", "Puedes traducir una clase simple de C# a Java."]),
  "2027-01-07": D("Autenticación JWT y roles en tu API",
    "Proteger endpoints como en un sistema real.",
    "Login que devuelve un JWT y endpoints protegidos por rol.",
    ["C#/.NET", "Ciberseguridad"],
    [I("Agrega `POST /api/auth/login` que valide usuario de prueba y devuelva un JWT.", 45),
      I("Protege POST/PUT/DELETE con `[Authorize(Roles = \"Admin\")]` y deja GET público.", 35),
      I("Prueba con Postman: sin token → 401, con token de usuario → 403, con admin → 200.", 30)],
    [`${ML}/aspnet/core/security/authentication/configure-jwt-bearer-authentication`],
    ["Sabes diferenciar 401 de 403.", "La clave de firma está fuera del código."]),
  "2027-01-08": D("Power Platform: Power Automate y Power Apps",
    "Automatizar un proceso sin código (lo piden AutoZone, Evenplan y otras).",
    "Flujo de Power Automate + app sencilla con capturas en el portafolio.",
    ["Power Platform", "IA/Automatización"],
    [I("Crea un flujo que, cuando agregues una fila a una hoja de Excel en OneDrive, te mande un correo con el resumen.", 45),
      I("Haz una Power App de lienzo que lea esa hoja y permita dar de alta registros.", 45),
      I("Toma capturas y documenta el caso de uso en tu README de portafolio.", 20)],
    ["https://learn.microsoft.com/es-es/training/powerplatform/power-automate", "https://learn.microsoft.com/es-es/training/powerplatform/power-apps"],
    ["El flujo se dispara solo.", "Puedes explicar cuándo conviene low-code y cuándo código."]),
  "2027-01-09": D("Portafolio y CV por perfil",
    "Presentar tu trabajo para 3 tipos de vacante: desarrollo, datos y soporte.",
    "3 versiones de CV (dev, datos, soporte) + GitHub con 3–4 repos fijados.",
    ["Inglés", "Git"],
    [I("Fija en GitHub: `inventario-api`, `mercado-practicas-ti`, `e2e`/`soporte` y escribe tu README de perfil.", 35),
      I("Haz 3 versiones del CV, cada una con los proyectos y palabras clave de ese perfil (usa la pestaña Vacantes → Habilidades).", 50),
      I("Actualiza LinkedIn (titular, proyectos con links) y pide a Claude que revise tu CV contra 2 vacantes reales.", 25,
        "En Vacantes, abre una vacante → «Pedir a Claude» → «Adaptar mi CV». Revisa y decide tú qué cambios aceptar.")],
    ["https://docs.github.com/es/account-and-profile/setting-up-and-managing-your-github-profile/customizing-your-profile/managing-your-profile-readme"],
    ["Cada CV cabe en 1 página.", "Cada proyecto tiene link, captura y cómo correrlo."]),

  // ───────── Semana 5 · Entrevistas y cierre ─────────
  "2027-01-11": D("Entrevista técnica 1: C#, POO, SQL y REST",
    "Responder en voz alta las preguntas técnicas más comunes.",
    "Grabación de 15 min respondiendo 10 preguntas + notas de mejora.",
    ["C#/.NET", "SQL"],
    [I("Responde en voz alta: POO (4 pilares), interfaz vs clase abstracta, `IEnumerable` vs `List`, async/await, inyección de dependencias.", 40),
      I("SQL en pizarra: JOINs, `GROUP BY` con `HAVING`, índices, normalización; resuelve 3 ejercicios en 30 min.", 40),
      I("REST: verbos, códigos, idempotencia, autenticación. Grábate y anota qué contestaste mal.", 30)],
    ["https://www.techinterviewhandbook.org/", "https://sqlbolt.com/"],
    ["Contestas 8 de 10 sin ver notas."]),
  "2027-01-12": D("Entrevista técnica 2: caso práctico de datos",
    "Resolver una prueba de datos cronometrada (Excel/SQL/Power BI).",
    "Caso resuelto en 60 min con conclusiones.",
    ["Excel", "Power BI", "SQL"],
    [I("Excel: tablas dinámicas, `BUSCARX`/`XLOOKUP`, `SUMAR.SI.CONJUNTO` y formato condicional sobre tu CSV (muchas vacantes hacen prueba de Excel).", 45),
      I("Caso cronometrado (60 min): «¿en qué región conviene buscar prácticas de datos?» con SQL + 1 visual en Power BI.", 50),
      I("Escribe tu respuesta como si fuera para un gerente: 5 líneas y 1 gráfica.", 15)],
    ["https://support.microsoft.com/es-es/excel"],
    ["Terminas en tiempo.", "Tu conclusión responde la pregunta, no solo describe datos."]),
  "2027-01-13": D("Explica tus proyectos en inglés",
    "Contar tu trabajo en inglés (37 vacantes piden inglés).",
    "Video de 2 min por proyecto en inglés (no tiene que ser público).",
    ["Inglés"],
    [I("Escribe el guion de 2 min por proyecto: problem → solution → tech → result.", 40),
      I("Grábate, escúchate y corrige pronunciación de 10 palabras técnicas.", 40),
      I("Practica «Tell me about yourself» y «Why this company?» para 2 vacantes reales.", 30)],
    ["https://www.efset.org/es/english-certificate/"],
    ["Hablas 2 minutos sin leer."]),
  "2027-01-14": D("Requerimiento sorpresa (simulacro de prueba técnica)",
    "Agregar una función nueva en tiempo limitado, como en una prueba técnica real.",
    "PR con la función, pruebas y README actualizados en menos de 90 min.",
    ["C#/.NET", "Testing/QA", "Git"],
    [I("Pide a Claude un requerimiento sorpresa para tu API (sin la solución) y estima cuánto te tomará.", 10),
      I("Impleméntalo en una rama con pruebas, en 80 minutos máximo.", 80),
      I("Abre el PR, compara el tiempo real contra tu estimación y anota qué te frenó.", 20)],
    [],
    ["Entregas en tiempo con pruebas en verde."]),
  "2027-01-15": D("Entrevista de soporte y QA",
    "Prepararte para las vacantes de soporte, service desk y tester.",
    "Banco de 10 respuestas STAR + 3 casos de troubleshooting resueltos.",
    ["Soporte/Redes", "Testing/QA"],
    [I("Resuelve en voz alta 3 casos: «la impresora no imprime», «un usuario no entra a su correo», «la app es lenta».", 40),
      I("QA: escribe casos de prueba (positivos, negativos, límite) para el login de tu API.", 35),
      I("Prepara 5 historias STAR (un problema, un error, trabajo en equipo, presión, aprender rápido).", 35)],
    ["https://www.techinterviewhandbook.org/behavioral-interview/"],
    ["Cada caso tiene diagnóstico paso a paso."]),
  "2027-01-16": D("Evaluación final del sprint",
    "Medir tu avance contra las vacantes y preparar el arranque de la residencia.",
    "Autoevaluación por habilidad + 10 postulaciones con el CV del perfil correcto.",
    ["Inglés"],
    [I("En la pestaña Vacantes → Habilidades marca tu nivel en cada habilidad y revisa cuáles vacantes ya cubres.", 30),
      I("Postula a 10 vacantes que ahora cubres (o envía correo a empresas que no tengan vacante publicada).", 60),
      I("Exporta el respaldo de la página y escribe tu plan de las primeras 2 semanas de residencia.", 20)],
    [],
    ["Tienes 3 repos de portafolio y 3 CV listos."])
};

// Tarea de postulación ligada a la habilidad del día (se agrega al bloque de residencia).
const postula = (s) => s.skills.length && !s.light
  ? [I(`Vacantes: filtra por la habilidad «${s.skills[0]}» y postula a 2 vacantes que la pidan (marca «Postulado»).`, 20,
      "En la pestaña Vacantes usa el filtro de Habilidad. Abre «Pedir a Claude → Adaptar mi CV» antes de enviar.")]
  : [];

export const HITOS_SPRINT = [
  { date: "2026-12-19", titulo: "Sprint · API + SQL + pandas en GitHub", detalle: "inventario-api con CRUD, EF Core y pruebas; mercado-practicas-ti con consultas y notebook." },
  { date: "2026-12-26", titulo: "Sprint · Dashboard de Power BI y kit de soporte", detalle: "Dashboard publicado con capturas y diagnóstico de red documentado." },
  { date: "2027-01-02", titulo: "Sprint · Pruebas E2E, Docker y automatización", detalle: "Playwright en verde, docker compose up funcionando y reporte.py." },
  { date: "2027-01-09", titulo: "Sprint · Portafolio y 3 CV por perfil", detalle: "API desplegada, JWT, Java básico y Power Platform documentados." },
  { date: "2027-01-16", titulo: "Fin del sprint de vacantes", detalle: "Autoevaluación por habilidad y 10 postulaciones con el CV correcto." }
];

export function apply(plan) {
  for (const day of plan.days) {
    const s = SPRINT[day.date];
    if (!s || day.date < SPRINT_START) continue;
    const orig = day.orig || { title: day.title, objective: day.objective, deliverable: day.deliverable, prog: day.blocks.find((b) => b.key === "prog") };
    day.orig = orig; // conserva el tema original por si quieres volver
    day.sprint = true;
    day.skills = s.skills;
    day.title = s.title;
    day.objective = s.objective;
    day.deliverable = s.deliverable;
    const resBase = (day.blocks.find((b) => b.key === "res")?.items || []).filter((it) => !it.t.startsWith("Vacantes: filtra por la habilidad"));
    const res = [...resBase, ...postula(s)];
    const prog = { key: "prog", label: `Sprint vacantes · ${s.title}`, icon: "💻", min: s.items.reduce((a, x) => a + x.min, 0), items: s.items, links: s.links, ...(s.ok.length ? { ok: s.ok } : {}) };
    const rest = day.blocks.filter((b) => !["res", "prog"].includes(b.key));
    // En días de descanso solo queda lo mínimo: sin algoritmo ni bloques largos.
    const keep = s.light ? rest.filter((b) => (s.skills.length ? ["rev", "cert"] : ["rev"]).includes(b.key)) : rest;
    day.blocks = [...(res.length ? [{ key: "res", label: "Residencia y postulación", icon: "🎯", min: res.reduce((a, x) => a + x.min, 0), items: res }] : []), prog, ...keep];
  }
  plan.hitos = [...plan.hitos.filter((h) => !h.titulo.startsWith("Sprint ·") && h.titulo !== "Fin del sprint de vacantes"), ...HITOS_SPRINT]
    .filter((h, i, a) => a.findIndex((x) => x.date + x.titulo === h.date + h.titulo) === i)
    .sort((a, b) => a.date.localeCompare(b.date));
  plan.sprint = { inicio: SPRINT_START, fin: "2027-01-16", nombre: "Sprint de habilidades para vacantes" };
  return plan;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const src = readFileSync(FILE, "utf8");
  const json = src.slice(src.indexOf("{"), src.lastIndexOf("}") + 1);
  const plan = apply(JSON.parse(json));
  const note = `/* Generado por tools/gen_plan.mjs (dashboard + plan de postulación) y después por tools/sprint_vacantes.mjs
 * (sprint de habilidades para vacantes desde ${SPRINT_START}). ${plan.days.length} sesiones del ${plan.days[0].date} al ${plan.days.at(-1).date}.
 * No lo edites a mano: vuelve a generarlo. */
`;
  writeFileSync(FILE, `${note}window.PLAN_DIARIO = ${JSON.stringify(plan)};\n`, "utf8");
  const n = plan.days.filter((d) => d.sprint).length;
  console.log(`OK: ${n} días del sprint aplicados (${SPRINT_START} → ${plan.sprint.fin}); hitos: ${plan.hitos.length}`);
}
