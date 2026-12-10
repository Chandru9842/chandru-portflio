export interface EngineeringStackGroup {
  id: string;
  title: string;
  items: string[];
  isVisible?: boolean;
  displayOrder?: number;
}

export interface EngineeringStackSectionConfig {
  visible: boolean;
  heading: string;
  subtitle: string;
  groups: EngineeringStackGroup[];
}

export const DEFAULT_ENGINEERING_STACK_HEADING =
  'Complete Engineering Stack & Computer Science Foundations';
export const DEFAULT_ENGINEERING_STACK_SUBTITLE =
  'Chandru (Chandru M) · Core to Applied AI';

export const DEFAULT_ENGINEERING_STACK_GROUPS: EngineeringStackGroup[] = [
  {
    id: 'stack-core-cs',
    title: 'Core Languages & CS Foundations',
    items: [
      'C',
      'C++',
      'Java',
      'Python',
      'JavaScript',
      'TypeScript',
      'SQL',
      'HTML5',
      'CSS3',
      'Data Structures and Algorithms (DSA)',
      'Object-Oriented Programming (OOP)',
      'Operating Systems (OS)',
      'Database Management Systems (DBMS)',
      'Computer Networks',
      'System Design',
    ],
    isVisible: true,
    displayOrder: 0,
  },
  {
    id: 'stack-fullstack',
    title: 'MERN & Enterprise Full-Stack',
    items: [
      'MERN Stack',
      'MongoDB',
      'Express.js',
      'React.js',
      'Node.js',
      'Spring Boot',
      'Hibernate',
      'JPA',
      'Maven',
      'FastAPI',
      'Tailwind CSS',
      'REST APIs',
      'GraphQL',
      'PostgreSQL',
      'MySQL',
    ],
    isVisible: true,
    displayOrder: 1,
  },
  {
    id: 'stack-cloud-devops',
    title: 'Cloud, DevOps & Automated Testing',
    items: [
      'Google Cloud (GCP)',
      'Docker',
      'CI/CD',
      'Git',
      'GitHub',
      'JUnit',
      'Jest',
      'Playwright',
    ],
    isVisible: true,
    displayOrder: 2,
  },
  {
    id: 'stack-applied-ai',
    title: 'Applied AI, LLMs & Agentic Systems',
    items: [
      'Artificial Intelligence',
      'Machine Learning',
      'Large Language Models (LLMs)',
      'RAG Pipelines',
      'Agentic AI',
      'Model Context Protocol (MCP)',
      'Explainable AI (SHAP)',
      'Optical Character Recognition (OCR)',
    ],
    isVisible: true,
    displayOrder: 3,
  },
];

export function buildDefaultEngineeringStackConfig(): EngineeringStackSectionConfig {
  return {
    visible: true,
    heading: DEFAULT_ENGINEERING_STACK_HEADING,
    subtitle: DEFAULT_ENGINEERING_STACK_SUBTITLE,
    groups: DEFAULT_ENGINEERING_STACK_GROUPS.map((g, idx) => ({
      ...g,
      items: [...g.items],
      displayOrder: idx,
    })),
  };
}

export function resolveEngineeringStackConfig(
  profile?: any
): EngineeringStackSectionConfig {
  const raw = profile?.engineeringStackConfig;
  if (!raw || typeof raw !== 'object') {
    return buildDefaultEngineeringStackConfig();
  }

  const visible = raw.visible !== false;
  const heading =
    raw.heading !== undefined
      ? String(raw.heading)
      : DEFAULT_ENGINEERING_STACK_HEADING;
  const subtitle =
    raw.subtitle !== undefined
      ? String(raw.subtitle)
      : DEFAULT_ENGINEERING_STACK_SUBTITLE;

  const groups: EngineeringStackGroup[] = Array.isArray(raw.groups)
    ? raw.groups
        .map((g: any, idx: number) => ({
          id: String(g?.id || `stack-group-${idx}`),
          title: String(g?.title ?? '').trim(),
          items: Array.isArray(g?.items)
            ? g.items.map((item: any) => String(item ?? '').trim()).filter(Boolean)
            : [],
          isVisible: g?.isVisible !== false,
          displayOrder: typeof g?.displayOrder === 'number' ? g.displayOrder : idx,
        }))
        .sort((a: EngineeringStackGroup, b: EngineeringStackGroup) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    : buildDefaultEngineeringStackConfig().groups;

  return {
    visible,
    heading,
    subtitle,
    groups,
  };
}
