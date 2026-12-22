import ProviderMonitoringFrame from '@/components/common/ProviderMonitoringFrame';

const MONITORING_URL =
  import.meta.env.VITE_INSTABOX_MONITORING_URL ||
  'http://137.131.38.172:3001/status/instabox-vm';

export default function MonitoringPage() {
  return (
    <ProviderMonitoringFrame
      title="Instabox VM Monitoring"
      url={new URL(MONITORING_URL, window.location.origin).toString()}
      envKey="VITE_INSTABOX_MONITORING_URL"
    />
  );
}
