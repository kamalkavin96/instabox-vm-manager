import ProviderMonitoringFrame from '@/components/common/ProviderMonitoringFrame';

const MONITORING_URL =
  import.meta.env.VITE_AIVEN_MONITORING_URL ||
  'http://137.131.38.172:3001/status/aiven-services';

export default function MonitoringPage() {
  return (
    <ProviderMonitoringFrame
      title="Aiven Services Monitoring"
      url={new URL(MONITORING_URL, window.location.origin).toString()}
      envKey="VITE_AIVEN_MONITORING_URL"
    />
  );
}
