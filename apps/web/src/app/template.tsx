/** Re-mounts on navigation, so every page enters with a short fade. */
export default function Template({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="animate-fade">{children}</div>;
}
