import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    paddingTop: 42,
    paddingBottom: 52,
    paddingHorizontal: 44,
    fontFamily: "Helvetica",
    color: "#172033",
    backgroundColor: "#ffffff",
  },
  topLine: {
    height: 5,
    backgroundColor: "#6d3fc0",
    marginBottom: 28,
  },
  brand: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#6d3fc0",
    letterSpacing: 1.5,
  },
  eyebrow: {
    marginTop: 28,
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#7651a8",
    letterSpacing: 1.2,
  },
  title: {
    marginTop: 10,
    fontSize: 31,
    lineHeight: 1.15,
    fontFamily: "Helvetica-Bold",
    color: "#182036",
  },
  subtitle: {
    marginTop: 12,
    fontSize: 12,
    lineHeight: 1.55,
    color: "#596579",
  },
  stageRow: {
    marginTop: 24,
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "#f4f0fa",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  stage: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#51328a",
  },
  sectionTitle: {
    marginTop: 28,
    marginBottom: 12,
    fontSize: 17,
    fontFamily: "Helvetica-Bold",
    color: "#182036",
  },
  step: {
    flexDirection: "row",
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#e9e7ee",
  },
  stepNumber: {
    width: 34,
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#7651a8",
  },
  stepBody: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#20283a",
  },
  stepText: {
    marginTop: 4,
    fontSize: 9,
    lineHeight: 1.45,
    color: "#596579",
  },
  callout: {
    marginTop: 22,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: "#6d3fc0",
    backgroundColor: "#f7f4fb",
  },
  calloutText: {
    fontSize: 10,
    lineHeight: 1.5,
    color: "#42345b",
  },
  benefitGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  benefit: {
    width: "48%",
    minHeight: 92,
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#f7f5fa",
  },
  benefitTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#39275b",
  },
  benefitText: {
    marginTop: 6,
    fontSize: 8.5,
    lineHeight: 1.45,
    color: "#596579",
  },
  featureColumns: {
    flexDirection: "row",
    gap: 22,
  },
  featureColumn: {
    flex: 1,
  },
  feature: {
    marginBottom: 8,
    fontSize: 9,
    lineHeight: 1.4,
    color: "#455064",
  },
  roles: {
    padding: 13,
    borderRadius: 8,
    backgroundColor: "#f7f5fa",
  },
  roleText: {
    fontSize: 9,
    lineHeight: 1.55,
    color: "#455064",
  },
  footer: {
    position: "absolute",
    left: 44,
    right: 44,
    bottom: 25,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#e9e7ee",
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#7a8291",
  },
});

const steps = [
  {
    title: "Capture customer and order details",
    text: "Keep customer profiles, appointments, order dates, and outfits connected.",
  },
  {
    title: "Design with the details in reach",
    text: "Record measurements, notes, references, and approvals alongside each outfit.",
  },
  {
    title: "Move work through production",
    text: "Assign production work, track dependencies, and see each outfit's current stage.",
  },
  {
    title: "Finish, deliver, and track payments",
    text: "Coordinate trials, alterations, quality checks, delivery, invoices, and payments.",
  },
];

export function ProductBrochurePDFDocument() {
  return (
    <Document
      title="Designer Studio - Product Brochure"
      author="Designer Studio"
      subject="Studio workflow and product overview"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.topLine} />
        <Text style={styles.brand}>DESIGNER STUDIO</Text>
        <Text style={styles.eyebrow}>A CONNECTED WORKFLOW FOR CUSTOM OUTFIT TEAMS</Text>
        <Text style={styles.title}>Every outfit has a journey. Keep the whole studio in step.</Text>
        <Text style={styles.subtitle}>
          Bring customer details, design work, production updates, fittings, delivery, and payments into one clear workflow.
        </Text>

        <View style={styles.stageRow}>
          {["DESIGN", "PRODUCTION", "FINISHING", "DELIVERY"].map((stage) => (
            <Text key={stage} style={styles.stage}>{stage}</Text>
          ))}
        </View>

        <Text style={styles.sectionTitle}>How it works</Text>
        {steps.map((step, index) => (
          <View key={step.title} style={styles.step}>
            <Text style={styles.stepNumber}>0{index + 1}</Text>
            <View style={styles.stepBody}>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepText}>{step.text}</Text>
            </View>
          </View>
        ))}

        <View style={styles.callout}>
          <Text style={styles.calloutText}>
            Keep customer information, outfit progress, team responsibilities, and important dates connected from first details to final delivery.
          </Text>
        </View>

        <View style={styles.footer} fixed>
          <Text>Designer Studio</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>

      <Page size="A4" style={styles.page}>
        <View style={styles.topLine} />
        <Text style={styles.brand}>DESIGNER STUDIO</Text>
        <Text style={styles.eyebrow}>WHAT CAN IMPROVE FOR YOUR STUDIO</Text>
        <Text style={styles.title}>Less chasing. More clarity.</Text>
        <Text style={styles.subtitle}>
          Replace scattered notes and separate follow-ups with a shared view of customers, outfits, work stages, and dates.
        </Text>

        <Text style={styles.sectionTitle}>A clearer way to work</Text>
        <View style={styles.benefitGrid}>
          <View style={styles.benefit}>
            <Text style={styles.benefitTitle}>Know what needs attention</Text>
            <Text style={styles.benefitText}>Role-based dashboards and deadline alerts help teams focus on assigned work and upcoming dates.</Text>
          </View>
          <View style={styles.benefit}>
            <Text style={styles.benefitTitle}>Keep the team aligned</Text>
            <Text style={styles.benefitText}>Teams share outfit statuses, assignments, and production history.</Text>
          </View>
          <View style={styles.benefit}>
            <Text style={styles.benefitTitle}>Find details faster</Text>
            <Text style={styles.benefitText}>Measurements, references, order history, and payments stay connected.</Text>
          </View>
          <View style={styles.benefit}>
            <Text style={styles.benefitTitle}>See the business clearly</Text>
            <Text style={styles.benefitText}>Review collected payments, pending balances, expenses, and studio activity.</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Tools for every stage</Text>
        <View style={styles.featureColumns}>
          <View style={styles.featureColumn}>
            <Text style={styles.feature}>- Customer profiles and order history</Text>
            <Text style={styles.feature}>- Measurements and reusable templates</Text>
            <Text style={styles.feature}>- Design references and customer uploads</Text>
            <Text style={styles.feature}>- Production dependencies and status history</Text>
          </View>
          <View style={styles.featureColumn}>
            <Text style={styles.feature}>- Trials, delivery dates, and deadline alerts</Text>
            <Text style={styles.feature}>- Payments, invoices, and business summaries</Text>
            <Text style={styles.feature}>- Employee attendance, salaries, and advances</Text>
            <Text style={styles.feature}>- Secure customer portal links</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Workspaces for the studio team</Text>
        <View style={styles.roles}>
          <Text style={styles.roleText}>
            Admin and Store Manager: oversee studio operations. Reception: handle customer and order coordination. Designer: manage design and finishing steps. Master: update assigned production work. Access is controlled by role and assignment.
          </Text>
        </View>

        <View style={styles.footer} fixed>
          <Text>Designer Studio</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
