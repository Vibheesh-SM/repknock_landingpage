import React from 'react';
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components';

export interface BetaConfirmationEmailProps {
  username?: string;
  platform: 'ANDROID' | 'IOS';
  email: string;
}

export function BetaConfirmationEmail({
  username,
  platform,
  email,
}: BetaConfirmationEmailProps) {
  const displayCallsign = username?.trim() ? `@${username.trim().toUpperCase()}` : 'FIGHTER';

  return (
    <Html>
      <Head />
      <Preview>You are on the RepKnock beta waitlist.</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={header}>
            <Text style={brand}>REPKNOCK</Text>
          </Section>

          <Heading style={heading}>You are on the beta waitlist.</Heading>

          <Text style={paragraph}>
            Hey {displayCallsign}, we reserved your spot for the RepKnock 1v1 push-up battle beta.
          </Text>

          <Section style={detailsBox}>
            <Text style={detailRow}>
              <strong>Account email:</strong> {email}
            </Text>
            <Text style={detailRow}>
              <strong>Platform:</strong> {platform}
            </Text>
            <Text style={detailRow}>
              <strong>Status:</strong> Confirmed for early access
            </Text>
          </Section>

          <Text style={paragraph}>
            We will send your download link as soon as your wave opens.
          </Text>

          <Hr style={hr} />

          <Text style={footer}>
            RepKnock Arena • On-device AI pose estimation • Zero cloud video storage
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export function renderBetaConfirmationPlainText({
  username,
  platform,
  email,
}: BetaConfirmationEmailProps): string {
  const displayCallsign = username?.trim() ? `@${username.trim().toUpperCase()}` : 'FIGHTER';
  return [
    'REPKNOCK — BETA WAITLIST CONFIRMED',
    '',
    `Hey ${displayCallsign}, we reserved your spot for the RepKnock 1v1 push-up battle beta.`,
    '',
    `Account email: ${email}`,
    `Platform: ${platform}`,
    'Status: Confirmed for early access',
    '',
    'We will send your download link as soon as your wave opens.',
    '',
    'RepKnock Arena • On-device AI pose estimation • Zero cloud video storage',
  ].join('\n');
}

const main = {
  backgroundColor: '#050509',
  fontFamily: '"Space Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  padding: '32px 16px',
};

const container = {
  backgroundColor: '#0A0B14',
  border: '2px solid #FF5500',
  margin: '0 auto',
  maxWidth: '520px',
  padding: '32px',
};

const header = {
  marginBottom: '20px',
};

const brand = {
  color: '#FF5500',
  fontSize: '14px',
  fontWeight: '800',
  letterSpacing: '0.18em',
  margin: '0',
};

const heading = {
  color: '#F5F6FA',
  fontSize: '26px',
  fontWeight: '800',
  lineHeight: '1.2',
  margin: '0 0 16px',
};

const paragraph = {
  color: '#B4B9D6',
  fontSize: '15px',
  lineHeight: '1.6',
  margin: '0 0 16px',
};

const detailsBox = {
  backgroundColor: '#050509',
  border: '1px solid #232742',
  padding: '16px',
  margin: '20px 0',
};

const detailRow = {
  color: '#F5F6FA',
  fontSize: '13px',
  lineHeight: '1.5',
  margin: '4px 0',
};

const hr = {
  borderColor: '#232742',
  margin: '24px 0',
};

const footer = {
  color: '#767CA3',
  fontSize: '12px',
  margin: '0',
};

export default BetaConfirmationEmail;
