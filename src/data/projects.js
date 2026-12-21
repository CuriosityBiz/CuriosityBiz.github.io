// The projects grid data — add a new entry here to grow the homepage.
// `id` selects the card icon + overflow illustration in HomepageProjects.

export const projects = [
  {
    id: 'mem-core',
    title: 'mem-core',
    description:
      'A memory web for AI tools: local-first, verbatim storage, hybrid retrieval. SQLite stays canonical for text; vectors live single-copy in a Lance table.',
    link: '/projects/mem-core',
    linkLabel: 'Read the design story',
    secondaryLink: '/projects/mem-core/deck',
    secondaryLabel: 'Watch the pitch deck',
  },
  {
    id: 'loci',
    title: 'loci',
    description:
      'An MCP server (fastmcp, stdio) that exposes mem-core to AI clients. Thin transport wrapper over the mem-core functional API — no business logic.',
    link: '/projects/loci',
    linkLabel: 'See what it does',
  },
  {
    id: 'more-soon',
    title: 'More projects soon',
    description:
      'The shelf is empty… for now. New experiments land here when they are fun enough to show.',
    placeholder: true,
  },
];