# Mirrors the data the React app used to seed from `mockData.ts`.
# Idempotent: running again just upserts.

puts "Seeding users…"

USERS = [
  {
    public_id: "u-001",
    username: "hexcore_dev",
    email: "hexcore@techswap.dev",
    role: "seller",
    password: "demo1234",
    avatar_url: "https://api.dicebear.com/9.x/identicon/svg?seed=hexcore_dev&backgroundColor=10b981",
    bio: "Ingeniero backend. Rust + Go. Monta homelabs en su tiempo libre.",
    tech_stack: %w[Rust Go PostgreSQL Kubernetes Linux],
    github_connected: true,
    linkedin_connected: true,
    trust_badges: ["Pro Tech", "Verified"],
    reputation: {
      "fulfillmentRatePct" => 98.4,
      "cancellationRatePct" => 1.1,
      "technicalTrustScore" => 94,
      "totalSales" => 142,
      "totalPurchases" => 67
    },
    member_since: Date.parse("2022-03-10")
  },
  {
    public_id: "u-buyer-demo",
    username: "buyer_demo",
    email: "buyer@techswap.dev",
    role: "buyer",
    password: "demo1234",
    avatar_url: "https://api.dicebear.com/9.x/identicon/svg?seed=buyer_demo&backgroundColor=8b5cf6",
    bio: "Comprador de hardware para homelab y ML.",
    tech_stack: %w[Python PyTorch Linux],
    github_connected: true,
    linkedin_connected: false,
    trust_badges: ["Verified"],
    reputation: {
      "fulfillmentRatePct" => 100,
      "cancellationRatePct" => 0,
      "technicalTrustScore" => 82,
      "totalSales" => 0,
      "totalPurchases" => 12
    },
    member_since: Date.parse("2024-08-01")
  },
  {
    public_id: "u-002",
    username: "silicon_lab",
    email: "silicon@techswap.dev",
    role: "seller",
    password: "demo1234",
    avatar_url: "https://api.dicebear.com/9.x/identicon/svg?seed=silicon_lab&backgroundColor=06b6d4",
    bio: "Entusiasta del hardware y consultor DevOps.",
    tech_stack: ["Python", "Terraform", "AWS", "C++"],
    github_connected: true,
    linkedin_connected: false,
    trust_badges: ["Verified", "Top Seller"],
    reputation: {
      "fulfillmentRatePct" => 96.2,
      "cancellationRatePct" => 2.6,
      "technicalTrustScore" => 88,
      "totalSales" => 89,
      "totalPurchases" => 41
    },
    member_since: Date.parse("2021-11-02")
  },
  {
    public_id: "u-004",
    username: "voltage_co",
    email: "voltage@techswap.dev",
    role: "seller",
    password: "demo1234",
    avatar_url: "https://api.dicebear.com/9.x/identicon/svg?seed=voltage_co&backgroundColor=f59e0b",
    bio: "Tienda especializada en componentes de alta gama.",
    tech_stack: %w[GPU CUDA TensorRT],
    github_connected: false,
    linkedin_connected: true,
    trust_badges: ["Pro Tech", "Verified", "Top Seller"],
    reputation: {
      "fulfillmentRatePct" => 99.1,
      "cancellationRatePct" => 0.4,
      "technicalTrustScore" => 97,
      "totalSales" => 311,
      "totalPurchases" => 0
    },
    member_since: Date.parse("2019-09-14")
  }
].freeze

USERS.each do |attrs|
  user = User.find_or_initialize_by(email: attrs[:email])
  user.assign_attributes(attrs)
  user.save!
  puts "  · #{user.username} (#{user.role})"
end

puts "Seeding forum threads…"

ForumThread.delete_all

THREADS = [
  {
    public_id: "t-001",
    title: "¿Mejores ajustes de PBO Curve Optimizer para Ryzen 9 7950X3D?",
    body: "Me he decidido por -25 en todos los núcleos, pero los núcleos CCD0 parecen necesitar más margen. ¿Alguien ha probado curvas por núcleo?",
    author_username: "compile_queen",
    author_avatar: "https://api.dicebear.com/9.x/identicon/svg?seed=compile_queen&backgroundColor=10b981",
    category: "Tuning",
    tags: %w[AMD Ryzen Overclocking],
    upvotes: 47,
    replies: 12,
    created_at: Time.zone.parse("2026-05-15")
  },
  {
    public_id: "t-002",
    title: "Subvoltaje de RTX 4090 para entrenamiento ML sostenido — tus curvas estables",
    body: "Busco curvas estables de -120mV / 2700MHz @ 0.95V. Comparte las que sobreviven 24h de fine-tuning de LLaMA.",
    author_username: "torch_lord",
    author_avatar: "https://api.dicebear.com/9.x/identicon/svg?seed=torch_lord&backgroundColor=06b6d4",
    category: "Optimization",
    tags: ["NVIDIA", "Subvoltaje", "ML"],
    upvotes: 81,
    replies: 24,
    created_at: Time.zone.parse("2026-05-10")
  },
  {
    public_id: "t-003",
    title: "Problemas de suspensión Linux en Framework 16 con kernel 6.10",
    body: "La suspensión S3 se despierta espontáneamente. ¿Alguien lo ha resuelto en Fedora 40+?",
    author_username: "nix_pilled",
    author_avatar: "https://api.dicebear.com/9.x/identicon/svg?seed=nix_pilled&backgroundColor=8b5cf6",
    category: "Troubleshooting",
    tags: ["Linux", "Framework", "Energía"],
    upvotes: 19,
    replies: 6,
    created_at: Time.zone.parse("2026-05-04")
  },
  {
    public_id: "t-004",
    title: "Asignación óptima de RAM en Docker Desktop con MBP M3 Pro 32GB",
    body: "Actualmente asigno 16GB pero Postgres + Redis + 3 servicios hacen swap intensamente. ¿Alternativas con WSL/Colima?",
    author_username: "k8s_kid",
    author_avatar: "https://api.dicebear.com/9.x/identicon/svg?seed=k8s_kid&backgroundColor=10b981",
    category: "Optimization",
    tags: %w[Docker macOS DevOps],
    upvotes: 32,
    replies: 11,
    created_at: Time.zone.parse("2026-04-30")
  },
  {
    public_id: "t-005",
    title: "Estación de trabajo para Rust + Embedded — comparte tu lista de componentes",
    body: "Objetivo: 16C/32T, 128GB ECC, 8TB NVMe. Presupuesto ~$3500. Comparte tus listas cortas.",
    author_username: "embeddedmom",
    author_avatar: "https://api.dicebear.com/9.x/identicon/svg?seed=embeddedmom&backgroundColor=f59e0b",
    category: "Builds",
    tags: ["Estación de trabajo", "Rust", "ECC"],
    upvotes: 28,
    replies: 9,
    created_at: Time.zone.parse("2026-05-18")
  },
  {
    public_id: "t-006",
    title: "¿Alguien más ve throttling en el i9-13900K con el perfil Intel predeterminado?",
    body: "Incluso a 253W PL2, mi chip baja 200MHz en Cinebench R23 pasados 90s. La refrigeración es un AIO 360.",
    author_username: "thermals_at_night",
    author_avatar: "https://api.dicebear.com/9.x/identicon/svg?seed=thermals&backgroundColor=06b6d4",
    category: "Troubleshooting",
    tags: ["Intel", "Temperaturas"],
    upvotes: 22,
    replies: 8,
    created_at: Time.zone.parse("2026-05-12")
  }
].freeze

THREADS.each { |attrs| ForumThread.create!(attrs) }

puts "Seeding hardware requests…"

HardwareRequest.delete_all

REQUESTS = [
  {
    public_id: "hr-001",
    title: "Busco kit de RAM DDR5 SODIMM 64GB",
    description: "Actualización de un mini-PC. Necesito 5600+ MT/s, preferiblemente perfil JEDEC estándar.",
    requested_specs: [
      { "label" => "Factor de forma", "value" => "SODIMM" },
      { "label" => "Capacidad", "value" => "64GB (2x32)" },
      { "label" => "Velocidad", "value" => "DDR5-5600 o superior" },
      { "label" => "Latencia", "value" => "CL40 o mejor" }
    ],
    author_username: "mini_pc_maxer",
    author_avatar: "https://api.dicebear.com/9.x/identicon/svg?seed=mini_pc&backgroundColor=8b5cf6",
    budget_max: 240,
    offers: 3,
    status: "Open",
    created_at: Time.zone.parse("2026-05-17")
  },
  {
    public_id: "hr-002",
    title: "RTX 4090 o RX 7900 XTX con 24GB VRAM para LLM local",
    description: "Ejecutando Llama 3.1 70B Q4 localmente. Necesito mínimo 24GB VRAM. La condición cosmética no importa.",
    requested_specs: [
      { "label" => "VRAM", "value" => ">= 24GB" },
      { "label" => "Caso de uso", "value" => "Inferencia LLM" },
      { "label" => "Condición", "value" => "Bueno o mejor" }
    ],
    author_username: "llm_tinkerer",
    author_avatar: "https://api.dicebear.com/9.x/identicon/svg?seed=llm_tinkerer&backgroundColor=10b981",
    budget_max: 1500,
    offers: 7,
    status: "Open",
    created_at: Time.zone.parse("2026-05-19")
  },
  {
    public_id: "hr-003",
    title: "NVMe de estación de trabajo — 4TB+ Gen4 con TBW bajo",
    description: "Para un equipo de computación científica. La durabilidad es prioritaria.",
    requested_specs: [
      { "label" => "Capacidad", "value" => "4TB+" },
      { "label" => "Interfaz", "value" => "PCIe Gen4 NVMe" },
      { "label" => "TBW usado", "value" => "< 30% del valorado" }
    ],
    author_username: "hpc_user",
    author_avatar: "https://api.dicebear.com/9.x/identicon/svg?seed=hpc_user&backgroundColor=06b6d4",
    budget_max: 380,
    offers: 2,
    status: "Open",
    created_at: Time.zone.parse("2026-05-16")
  },
  {
    public_id: "hr-004",
    title: "Portátil compatible con Linux, 32GB+ RAM y buena salud de batería",
    description: "Máquina de desarrollo diaria. Prefiero ThinkPad o Framework. Batería al 90%+ requerida.",
    requested_specs: [
      { "label" => "RAM", "value" => "32GB+" },
      { "label" => "Salud de batería", "value" => ">= 90%" },
      { "label" => "Sistema operativo", "value" => "Compatible con Linux" }
    ],
    author_username: "wfh_dev",
    author_avatar: "https://api.dicebear.com/9.x/identicon/svg?seed=wfh_dev&backgroundColor=f59e0b",
    budget_max: 1400,
    offers: 5,
    status: "Open",
    created_at: Time.zone.parse("2026-05-13")
  },
  {
    public_id: "hr-005",
    title: "Placa base AM5 X670E con buena fase de alimentación",
    description: "Sustitución de una placa defectuosa. Necesito VRM sólido para el 7950X3D.",
    requested_specs: [
      { "label" => "Socket", "value" => "AM5" },
      { "label" => "Chipset", "value" => "X670E" },
      { "label" => "VRM", "value" => "16+2 fases o mejor" }
    ],
    author_username: "board_burner",
    author_avatar: "https://api.dicebear.com/9.x/identicon/svg?seed=board_burner&backgroundColor=8b5cf6",
    budget_max: 320,
    offers: 1,
    status: "Open",
    created_at: Time.zone.parse("2026-05-11")
  }
].freeze

REQUESTS.each { |attrs| HardwareRequest.create!(attrs) }

puts "Done. #{User.count} users, #{ForumThread.count} threads, #{HardwareRequest.count} requests."
