export const REPORT_REASONS = [
    ['unknown', 'Ei ole tuvastatud'],
    ['equipment-failure-unreported', 'Tootmisseadme rike ja sellest teatamata jätmine'],
    ['treatment-failure', 'Reoveepuhasti iseseisev rike'],
    ['nutrient-runoff', 'Põllumajanduslik toitainete äravool'],
    ['other', 'Muu põhjus']
];

const REQUIRED_EVIDENCE = ['E01', 'E02A', 'E02B', 'E03', 'E04'];

export function evaluateReport(report, gameState) {
    const evidence = new Set(report.evidenceIds);
    const correctCompany = report.companyId === 'C01';
    const supportedCompany = evidence.has('E02B') &&
        (evidence.has('E03') || evidence.has('E04'));

    const checks = [
        { label: 'Õige saasteaine (CU)', passed: report.substanceCode === 'CU' },
        { label: 'Õige reostuse jõkke sattumise koht (S03)', passed: report.stationId === 'S03' },
        { label: 'Õige põhjustaja (NordMetal, C01)', passed: correctCompany },
        { label: 'Õige juhtumi põhjus', passed: report.reason === 'equipment-failure-unreported' },
        { label: 'Põhjustajat toetavad kanalisatsiooniproov ja kontrollitõendid', passed: supportedCompany },
        { label: 'Kõik viis tõendit lisatud aruandele', passed: REQUIRED_EVIDENCE.every(id => evidence.has(id)) },
        { label: 'Reostusallikas peatatud', passed: gameState.sourceStopped },
        { label: 'Järelkontroll sooritatud', passed: gameState.completedActions.includes('A03') },
        { label: 'Keskkonnarisk kuni 50/100', passed: gameState.risk <= 50 },
        { label: 'Aeg ja eelarve lubatud piirides', passed: gameState.elapsedHours <= 12 && gameState.budget >= 0 }
    ];

    let outcome = 'failure';
    let title = 'Ebaõnnestumine';
    let explanation = 'Aruanne ei tõenda piisavalt reostuse tegelikku põhjustajat. Uuri reostusahelat ja registreeri kontrollitavad tõendid.';
    if (checks.every(check => check.passed)) {
        outcome = 'success';
        title = 'Täielik edu';
        explanation = 'Tuvastasid reostuse põhjuse tõendite abil, peatasid allika ning viisid läbi järelkontrolli lubatud aja ja eelarve piires.';
    } else if (correctCompany && supportedCompany) {
        outcome = 'partial';
        title = 'Osaline edu';
        explanation = 'Reostuse põhjustaja on tõendatud, kuid osa täieliku edu tingimustest jäi täitmata. Vaata allolevaid kontrollpunkte.';
    }

    return {
        outcome,
        title,
        explanation,
        checks,
        report: { ...report, evidenceIds: [...report.evidenceIds] },
        statistics: {
            time: gameState.time,
            elapsedHours: gameState.elapsedHours,
            hoursRemaining: gameState.hoursRemaining,
            spent: 12000 - gameState.budget,
            budget: gameState.budget,
            risk: gameState.risk,
            sourceStopped: gameState.sourceStopped,
            completedActions: [...gameState.completedActions]
        }
    };
}
