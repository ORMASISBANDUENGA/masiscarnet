import { useEffect, useState } from "react";

export type MasisLanguage = "fr" | "en";

const english: Record<string, string> = {
  "carnet de dépenses": "expense journal",
  "Espace privé": "Private space",
  "VOTRE ARGENT, EN CLAIR": "YOUR MONEY, CLEARLY",
  "Un carnet simple.": "A simple journal.",
  "Des choix plus sereins.": "More confident choices.",
  "Vos revenus, vos besoins et vos échéances réunis au même endroit.":
    "Your income, needs, and due dates together in one place.",
  "Chaque montant garde sa juste place : reçu, dépensé ou encore dû.":
    "Every amount stays in its proper place: received, spent, or still owed.",
  "Confidentiel par conception": "Private by design",
  "Vos données restent à vous": "Your data stays yours",
  "VOTRE CARNET PERSONNEL": "YOUR PERSONAL JOURNAL",
  "Connectez-vous à votre espace": "Sign in to your space",
  "Créez votre espace personnel": "Create your personal space",
  "Connectez-vous avec votre e-mail et votre mot de passe MASIS.":
    "Sign in with your MASIS email and password.",
  "Créez un compte MASIS avec une adresse e-mail et un mot de passe.":
    "Create a MASIS account with an email address and password.",
  "Accéder à l’espace personnel": "Access my personal space",
  "Créer mon compte MASIS": "Create my MASIS account",
  "Nom complet": "Full name",
  "Adresse e-mail": "Email address",
  "Mot de passe": "Password",
  "Mot de passe (10 caractères minimum)": "Password (at least 10 characters)",
  "Confirmation du mot de passe": "Confirm password",
  "Créer un compte": "Create an account",
  "Déjà un compte ? Se connecter": "Already registered? Sign in",
  "Pas encore de compte ? Créer un compte": "New to MASIS? Create an account",
  "Connexion sécurisée. Aucun accès à vos comptes bancaires.":
    "Secure sign-in. No access to your bank accounts.",
  "MON ESPACE": "MY SPACE",
  "Vue d’ensemble": "Overview",
  "Mes opérations": "Transactions",
  "Mes dettes": "My debts",
  Échéances: "Due dates",
  Dépenses: "Expenses",
  Notifications: "Notifications",
  Paramètres: "Settings",
  "Mon espace": "My space",
  Monnaie: "Currency",
  "Choisir la monnaie": "Choose currency",
  "Se déconnecter": "Sign out",
  "Une règle, votre rythme.": "A rule at your pace.",
  "Avant la fin du mois, protégez au moins 30 % de vos revenus.":
    "Before month-end, protect at least 30% of your income.",
  "Compte privé": "Private account",
  "Mon compte": "My account",
  "Voici où en sont vos finances aujourd’hui.":
    "Here is where your finances stand today.",
  "Ajouter une entrée": "Add income",
  "Solde de trésorerie estimé": "Estimated cash balance",
  "À partir des opérations enregistrées": "Based on recorded transactions",
  "Pas le solde bancaire": "Not your bank balance",
  "Revenus ce mois-ci": "Income this month",
  "Entrées enregistrées": "Income recorded",
  "Sorties ce mois-ci": "Outflows this month",
  "Dépenses et remboursements payés": "Expenses and debt payments",
  "Dettes restantes": "Debt remaining",
  "Passif restant à rembourser": "Outstanding liabilities",
  "VOTRE GARDE-FOU DU MOIS": "YOUR MONTHLY GUARDRAIL",
  "Règle des 70 %": "70% rule",
  "Réserve protégée": "Protected reserve",
  "Plafond de sorties": "Spending limit",
  "Encore disponible": "Still available",
  "Dernier jour du mois": "Last day of the month",
  "Au moins": "At least",
  "reste protégé jusqu’à la fin du mois.": "remains protected until month-end.",
  "LE JOURNAL": "THE JOURNAL",
  "Opérations récentes": "Recent transactions",
  "Voir le carnet": "View journal",
  "Votre carnet commence ici": "Your journal starts here",
  "Ajoutez un revenu, un besoin payé ou un remboursement pour voir vos opérations.":
    "Add income, a paid need, or a debt payment to see transactions here.",
  "Enregistrer mon premier revenu": "Record my first income",
  Revenu: "Income",
  "Remboursement de dette": "Debt payment",
  "Besoin / dépense": "Need / expense",
  "À NE PAS OUBLIER": "DON'T FORGET",
  "Rien d’urgent à signaler": "Nothing urgent to report",
  "Les dettes dues sous 7 jours apparaîtront ici.":
    "Debts due within 7 days will appear here.",
  "En retard": "Overdue",
  "Échéance aujourd’hui": "Due today",
  "SUIVI DES PASSIFS": "LIABILITY TRACKER",
  "Ajouter une dette": "Add a debt",
  "Aucune dette enregistrée.": "No debts recorded.",
  "dû le": "due",
  "Enregistrer un remboursement": "Record a payment",
  "Une dette est entièrement remboursée.": "A debt has been fully repaid.",
  "UN REPÈRE": "A NOTE",
  "Une dette n’est pas une dépense payée.": "A debt is not a paid expense.",
  "Le solde emprunté est un passif. Seul le remboursement enregistré compte dans vos sorties du mois.":
    "Borrowed principal is a liability. Only a recorded repayment counts toward this month's outflows.",
  "Suivi manuel": "Manual tracking",
  "Changer la monnaie ne convertit pas les montants":
    "Changing currency does not convert amounts",
  "Un outil de suivi, pas un conseil financier.":
    "A tracking tool, not financial advice.",
  "Fenêtre MASIS": "MASIS window",
  "Toutes les opérations": "All transactions",
  "Entrée d’argent": "Income",
  "Besoin payé": "Paid need",
  "Nouvelle dette": "New debt",
  "Réglages et sécurité": "Preferences and security",
  "Changer le mot de passe": "Change password",
  "Mot de passe actuel": "Current password",
  "Nouveau mot de passe": "New password",
  "Confirmer le nouveau mot de passe": "Confirm new password",
  "Enregistrer le nouveau mot de passe": "Save new password",
  "Langue de l’application": "App language",
  Français: "French",
  Anglais: "English",
  Apparence: "Appearance",
  "Mode sombre": "Dark mode",
  "Mode clair": "Light mode",
  Fermer: "Close",
  Annuler: "Cancel",
  Enregistrer: "Save",
  "Cette fenêtre ne contient aucun élément pour le moment.":
    "There is nothing to show in this window yet.",
  "Aucune notification pour le moment.": "No notifications right now.",
  "Prochaine échéance": "Upcoming due date",
  "Votre mot de passe a été modifié. Les autres sessions ont été déconnectées.":
    "Your password has been changed. Other sessions have been signed out.",
  "Les mots de passe ne correspondent pas.": "The passwords do not match.",
  "Mot de passe actuel incorrect.": "Current password is incorrect.",
  "Ouverture de votre carnet…": "Opening your journal…",
  "Chargement de vos comptes…": "Loading your accounts…",
  "Connexion réussie.": "Signed in successfully.",
  "Votre espace MASIS est prêt.": "Your MASIS space is ready.",
  "Le nouveau mot de passe doit contenir au moins 10 caractères.":
    "The new password must contain at least 10 characters.",
  Onglets: "Sections",
  "Ouvrir les onglets MASIS": "Open MASIS sections",
  "La règle préventive du mois est terminée aujourd’hui. Vos opérations restent visibles dans le carnet.":
    "The monthly spending safeguard ends today. Your transactions remain in the journal.",
  "Calculé comme 30 % des revenus du mois. Les sorties comprennent dépenses et remboursements réellement payés.":
    "Calculated as 30% of this month's income. Outflows include expenses and debt payments actually made.",
  "Les rappels sont affichés dans l’application; ils ne déclenchent pas de notification système ou par e-mail.":
    "Reminders appear in the app; they do not trigger system or email notifications.",
  "Enregistrer un revenu": "Record income",
  "Enregistrer un besoin payé": "Record a paid need",
  "Enregistrer la dépense": "Record expense",
  "Enregistrer le paiement": "Record payment",
  "Enregistrer le revenu": "Record income",
  "NOUVELLE ENTRÉE": "NEW INCOME",
  "SORTIE DE TRÉSORERIE": "CASH OUTFLOW",
  "NOUVEAU PASSIF": "NEW LIABILITY",
  "PAIEMENT EFFECTUÉ": "PAYMENT MADE",
  "Nom de la dette": "Debt name",
  "Libellé du remboursement": "Payment description",
  "Source du revenu": "Income source",
  "Libellé du besoin": "Need description",
  Créancier: "Creditor",
  "Montant initial": "Original amount",
  Montant: "Amount",
  "Date d’échéance": "Due date",
  "Date de l’opération": "Transaction date",
  "Vérifiez le libellé et le montant saisi.":
    "Check the description and amount entered.",
  "Indiquez le créancier et la date d’échéance.":
    "Enter the creditor and due date.",
  "Disponible avant la fin du mois :": "Available before month-end:",
  "Ce montant doit respecter la limite de 70 %.":
    "This amount must stay within the 70% limit.",
  "Ajouter la dette": "Add debt",
  "Réserve à protéger jusqu’à la fin du mois":
    "Reserve to protect until month-end",
  "Échéances proches (maximum suggéré)":
    "Upcoming due dates (suggested maximum)",
  "Besoins essentiels / autres dettes": "Essential needs / other debts",
  "J’ai compris": "Got it",
  "Comment garder le cap ?": "How can I stay on track?",
  "Budget du prochain mois": "Next month's budget",
  "Préparez le salaire prévu pour": "Plan the expected salary for",
  "Le budget enregistré est une prévision : aucune somme ne sort avant de valider une sortie.":
    "This budget is a forecast: no money leaves until you confirm an outflow.",
  "Salaire mensuel estimé": "Estimated monthly salary",
  "Réserve protégée (30 %)": "Protected reserve (30%)",
  "Plafond planifiable (70 %)": "Planning limit (70%)",
  "Type de poste": "Budget item type",
  Besoin: "Need",
  "Choisir une dette": "Choose a debt",
  "Nom du besoin": "Need name",
  "Ex. Loyer, nourriture…": "E.g. rent, groceries…",
  "Montant prévu": "Planned amount",
  Retirer: "Remove",
  "Ajouter un besoin": "Add a need",
  "Enregistrer le budget": "Save budget",
  "Sorties à enregistrer": "Outflows to record",
  "Choisissez un élément et confirmez son paiement. Il ne sera comptabilisé qu’après validation de la fenêtre Sortie.":
    "Choose an item and confirm payment. It is counted only after confirming in the Outflow window.",
  "Ajoutez des besoins ou remboursements au budget pour les retrouver ici.":
    "Add needs or debt payments to your plan to find them here.",
  "Poste sans libellé": "Unnamed item",
  "Dette planifiée": "Planned debt payment",
  "Besoin planifié": "Planned need",
  Sortie: "Outflow",
  "Budget prévisionnel enregistré.": "Forecast budget saved.",
  "Vérifiez le salaire prévu et chaque montant du budget.":
    "Check the expected salary and each budget amount.",
  "utilisés": "used",
  "Dette sélectionnée :": "Selected debt:",
  "Solde restant :": "Remaining balance:",
  "Marquer comme lue": "Mark as read",
  "Priorités de votre budget prévu": "Priorities from your planned budget",
  "Préparer la sortie": "Prepare outflow",
  "Dette enregistrée": "Recorded debt",
  "Inscrire une dette n’est pas une dépense. Seul un remboursement réellement payé réduira votre plafond mensuel.":
    "Recording a debt is not an expense. Only an actual repayment reduces your monthly limit.",
};

export function useMasisLanguage() {
  const [language, setLanguageState] = useState<MasisLanguage>(() => {
    if (typeof window === "undefined") return "fr";
    return localStorage.getItem("masis-language") === "en" ? "en" : "fr";
  });
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const setLanguage = (value: MasisLanguage) => {
    setLanguageState(value);
    localStorage.setItem("masis-language", value);
    document.documentElement.lang = value === "fr" ? "fr" : "en";
  };
  const t = (french: string) =>
    language === "en" ? (english[french] ?? french) : french;
  return { language, setLanguage, t };
}
