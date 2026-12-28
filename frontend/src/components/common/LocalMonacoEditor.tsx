import { lazy, Suspense, type ComponentProps } from 'react';

// Load the bundled editor only when an editor is actually rendered. This
// avoids putting Monaco's large worker/language bundle on the login path.
const localEditor = () => import('@/config/monacoConfig').then(() => import('@monaco-editor/react'));
const Editor = lazy(localEditor);
const Diff = lazy(() => localEditor().then((module) => ({ default: module.DiffEditor })));

export default function LocalMonacoEditor(props: ComponentProps<typeof Editor>) {
  return (
    <Suspense fallback={props.loading === undefined ? <span className="text-muted-foreground text-sm">Loading editor…</span> : props.loading}>
      <Editor {...props} />
    </Suspense>
  );
}
export function DiffEditor(props: ComponentProps<typeof Diff>) {
  return (
    <Suspense fallback={props.loading === undefined ? <span className="text-muted-foreground text-sm">Loading editor…</span> : props.loading}>
      <Diff {...props} />
    </Suspense>
  );
}
