export const dynamic = 'force-dynamic';
import { createSettingsSectionRoute } from '@/lib/api-helpers';

const { GET, POST } = createSettingsSectionRoute('countdown');
export { GET, POST };
