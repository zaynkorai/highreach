import { redirect } from "next/navigation";
import { getSessionWithRole } from "@/lib/auth/session";
import { CustomFieldService } from "@/lib/services/custom-field.service";
import { CustomFieldsClient } from "./custom-fields-client";

export default async function CustomFieldsPage() {
    const session = await getSessionWithRole();
    if (!session) redirect("/login");

    const definitions = await CustomFieldService.listDefinitions(session.tenantId);
    return <CustomFieldsClient initialDefinitions={definitions} />;
}
