/** Panel: osobna, jasna przestrzeń bez animacji strony. */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return <div data-panel="" className="min-h-screen bg-cream-soft">{children}</div>;
}
