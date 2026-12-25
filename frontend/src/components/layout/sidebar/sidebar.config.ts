import type { NavigationGroup } from './sidebar.types';

import { instaboxNavigation } from '@/features/instabox/instabox.navigation';
import { cloudflareNavigation } from '@/features/cloudflare/cloudflare.navigation';
import { huggingfaceNavigation } from '@/features/huggingface/huggingface.navigation';
import { oracleNavigation } from '@/features/oracle/oracle.navigation';
import { tailscaleNavigation } from '@/features/tailscale/navigation';
import { gcpNavigation } from '@/features/gcp';
import { awsNavigation } from '@/features/aws';
import { aivenNavigation } from '@/features/aiven/aiven.navigation';
import { mongodbAtlasNavigation } from '@/features/mongodb-atlas/navigation';
import { renderNavigation } from '@/features/render/navigation';
import { vercelNavigation } from '@/features/vercel/navigation';
import { azureNavigation } from '@/features/azure/navigation';
import { amplifyNavigation } from '@/features/amplify/navigation';
import { koyebNavigation } from '@/features/koyeb/navigation';
import { toolsNavigation } from '@/features/tools/navigation';

export const navigationGroups: NavigationGroup[] = [
  instaboxNavigation,
  cloudflareNavigation,
  huggingfaceNavigation,
  oracleNavigation,
  tailscaleNavigation,
  gcpNavigation,
  awsNavigation,
  aivenNavigation,
  mongodbAtlasNavigation,
  renderNavigation,
  vercelNavigation,
  azureNavigation,
  amplifyNavigation,
  koyebNavigation,
  toolsNavigation,
];
