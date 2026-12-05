# Outfit Workflow

Each outfit moves through the workflow independently. The flowchart shows the valid status transitions and the checks required to move through key gates.

![Outfit production workflow flowchart](./OUTFIT_WORKFLOW.svg)

The three stage groups contain all 17 outfit statuses:

| Stage | Statuses |
|---|---|
| **Design** | `DRAFT`, `DESIGN_IN_PROGRESS`, `WAITING_FOR_REFERENCES` |
| **In Production** | `WAITING_FOR_DEPENDENCIES`, `PRODUCTION_READY`, `PATTERN_DRAFTING`, `MAGGAM_WORK`, `MAGGAM_REVIEW`, `MAGGAM_REVIEWED`, `FABRIC_CUTTING`, `STITCHING` |
| **Finishing & Delivery** | `PRODUCTION_COMPLETED`, `TRIAL`, `ALTERATION`, `QC`, `READY_FOR_DELIVERY`, `DELIVERED` |

## Transition gates

- **Release from reference review:** at least one pattern reference must exist, and all pattern references must be locked.
- **Release from dependency hold:** every dependency must be marked available.
- **Pattern drafting:** routes to Maggam Work when Maggam is required; otherwise it routes directly to Fabric Cutting.
- **Maggam review:** a Designer, Store Manager, or Admin can approve the work or send it back for rework.
- **Delivery completion:** a completion photo is required before an outfit can transition from Ready for Delivery to Delivered.

## Role ownership

- **Design and release:** Designer, Store Manager, or Admin.
- **Production stages:** Master, Store Manager, or Admin; a Designer can approve Maggam review or return it for rework.
- **Trials, alterations, and quality control:** Designer, Store Manager, or Admin.
- **Mark as delivered:** Reception, Store Manager, or Admin.

The application validates transitions and prerequisites in the [workflow service](../src/lib/workflow.ts). For the broader product and role overview, see [Application Overview](./APPLICATION_OVERVIEW.md).
