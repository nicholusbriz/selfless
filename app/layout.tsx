// app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from './providers';
import PWAInstall from '@/components/PWAInstall';
import { ActivityTracker } from '@/components/ActivityTracker';
import { SessionValidator } from '@/components/SessionValidator';
import { OnlineUsersProviderWrapper } from '@/components/OnlineUsersProviderWrapper';
import { FeaturedVideoCard } from '@/components/FeaturedVideoCard';

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.selflessstudentportal.org'),
  alternates: { canonical: '/' },
  applicationName: "Selfless",
  title: "Selfless Student Self Service Portal | Centralized Multi-Tenant Platform",
  description: "Selfless Student Self Service Portal is the official centralized multi-tenant platform for students across all Selfless Tech Centers. Students can track BYU-Idaho courses and credits, receive tutor feedback, participate in daily chores, communicate with peers, access organizational policies, receive announcements, and manage their academic journey through one centralized student portal.",
  keywords: "Selfless, Selfless Student Portal, Selfless Student Self Service Portal, Freedom City Tech Center, Mbale Tech Center, Masaka Tech Center, Jinja Tech Center, Ntinda Tech Center, Sseta Tech Center, Lira Tech Center, Seeta Tech Center, Kololo Tech Center, Kaboowa Tech Center, BYU Idaho, Student Portal, Student Management System, Academic Tracking, Student Self Service, Tutor Management, Student Collaboration, Selfless Organization, Uganda Student Portal, Nicholus Turyamureba, Atbriz, Tech Center Uganda, Education Uganda, Online Learning Uganda, Student Management System Uganda, Academic Portal, Multi-tenant Student Portal, Centralized Education Platform, BYU-Idaho Courses Uganda, Tech Education Africa, Digital Learning Platform, Student Collaboration Tool, Academic Progress Tracking, Tutor Feedback System, Course Registration Portal, Credit Management System, Study Partner Finder, Academic Dashboard, Student Self Service Portal Uganda, Tech Center Management, Educational Organization Uganda, BYU-Idaho Online Courses, Student Portal Africa, Academic Management System, Tech Center Network, Educational Platform Uganda, Student Success Portal, Academic Journey Management, Tech Center Students, BYU-Idaho Academic Programs, Student Portal System, Educational Technology Uganda, Digital Education Platform, Student Academic Portal, Tech Center Education, Academic Tracking System, Student Management Platform, Educational Portal Uganda, Academic Success Platform, Tech Center Learning, Student Academic Management, BYU-Idaho Student Portal, Educational Management System, Student Portal Technology, Academic Progress Portal, Tech Center Academic Platform, Student Learning Portal, Educational Tech Platform, Academic Student Portal, Tech Center Education System, Student Academic Platform, Digital Academic Portal, Educational Student Portal, Academic Learning Platform, Student Education Portal, Tech Center Academic System, Student Success Platform, Academic Management Portal, Educational Learning Platform, Student Academic System, Tech Center Portal, Academic Student System, Educational Portal System, Student Learning System, Academic Portal System, Tech Center System, Educational System Uganda, Student System Uganda, Academic System Uganda, Portal System Uganda, Learning Platform Uganda, Education Platform Uganda, Student Platform Uganda, Academic Platform Uganda, Tech Platform Uganda, Digital Platform Uganda, Online Platform Uganda, Web Platform Uganda, App Platform Uganda, Software Platform Uganda, System Platform Uganda, Management Platform Uganda, Tracking Platform Uganda, Collaboration Platform Uganda, Communication Platform Uganda, Feedback Platform Uganda, Registration Platform Uganda, Dashboard Platform Uganda, Portal Platform Uganda, Learning System Uganda, Education System Uganda, Student System Uganda, Academic System Uganda, Tech System Uganda, Digital System Uganda, Online System Uganda, Web System Uganda, App System Uganda, Software System Uganda, Management System Uganda, Tracking System Uganda, Collaboration System Uganda, Communication System Uganda, Feedback System Uganda, Registration System Uganda, Dashboard System Uganda, Portal System Uganda, Learning Application Uganda, Education Application Uganda, Student Application Uganda, Academic Application Uganda, Tech Application Uganda, Digital Application Uganda, Online Application Uganda, Web Application Uganda, App Application Uganda, Software Application Uganda, Management Application Uganda, Tracking Application Uganda, Collaboration Application Uganda, Communication Application Uganda, Feedback Application Uganda, Registration Application Uganda, Dashboard Application Uganda, Portal Application Uganda, Learning Tool Uganda, Education Tool Uganda, Student Tool Uganda, Academic Tool Uganda, Tech Tool Uganda, Digital Tool Uganda, Online Tool Uganda, Web Tool Uganda, App Tool Uganda, Software Tool Uganda, Management Tool Uganda, Tracking Tool Uganda, Collaboration Tool Uganda, Communication Tool Uganda, Feedback Tool Uganda, Registration Tool Uganda, Dashboard Tool Uganda, Portal Tool Uganda",
  authors: [{ name: "Nicholus Turyamureba", url: "https://www.selflessstudentportal.org" }],
  creator: "Atbriz",
  publisher: "Atbriz",
  icons: {
    icon: "/icon-512x512.png",
    shortcut: "/icon-512x512.png",
    apple: "/icon-512x512.png",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Selfless Portal",
    startupImage: [
      {
        url: "/icon-512x512.png",
        media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3)",
      },
      {
        url: "/icon-512x512.png",
        media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3)",
      },
      {
        url: "/icon-512x512.png",
        media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)",
      },
      {
        url: "/icon-512x512.png",
        media: "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3)",
      },
      {
        url: "/icon-512x512.png",
        media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3)",
      },
    ],
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    siteName: "Selfless Student Self Service Portal",
    title: "Selfless Student Self Service Portal | Centralized Multi-Tenant Platform",
    description: "The official centralized multi-tenant platform for students across all Selfless Tech Centers. Track BYU-Idaho courses, receive tutor feedback, manage academic progress, and collaborate with peers through one unified student portal serving Freedom City, Mbale, Masaka, Jinja, Ntinda, Sseta, and Lira Tech Centers.",
    url: "https://www.selflessstudentportal.org",
    images: [
      {
        url: "/freedom.png",
        width: 512,
        height: 512,
        alt: "Selfless Student Self Service Portal Logo",
      },
    ],
  },
  verification: {
    google: "CWp1CoMCJwY7mM1h2Ds4IjRT6rRLqmNL3hy8-mU_MLQ",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "var(--navy-deep)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`h-full antialiased ${inter.variable} ${jetbrainsMono.variable}`}
      data-scroll-behavior="smooth"
    >
      <head>
        <link rel="icon" href="/icon-512x512.png" />
        <link rel="apple-touch-icon" href="/icon-72x72.png" sizes="72x72" />
        <link rel="apple-touch-icon" href="/icon-96x96.png" sizes="96x96" />
        <link rel="apple-touch-icon" href="/icon-128x128.png" sizes="128x128" />
        <link rel="apple-touch-icon" href="/icon-144x144.png" sizes="144x144" />
        <link rel="apple-touch-icon" href="/icon-152x152.png" sizes="152x152" />
        <link rel="apple-touch-icon" href="/icon-192x192.png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/icon-384x384.png" sizes="384x384" />
        <link rel="apple-touch-icon" href="/icon-512x512.png" sizes="512x512" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Selfless" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                "name": "Selfless",
                "legalName": "Selfless Organization",
                "url": "https://www.selflessstudentportal.org",
                "logo": "https://www.selflessstudentportal.org/icon-512x512.png",
                "description": "Selfless is an educational organization operating multiple tech centers across Uganda, providing BYU-Idaho academic programs and technical education through a centralized student self-service portal.",
                "foundingDate": "2020",
                "founder": {
                  "@type": "Person",
                  "name": "Nicholus Turyamureba",
                  "alternateName": "Atbriz",
                  "jobTitle": "Founder & Director",
                  "url": "https://www.selflessstudentportal.org"
                },
                "contactPoint": {
                  "@type": "ContactPoint",
                  "telephone": "+256761996296",
                  "contactType": "customer service",
                  "email": "turyamurebanicholus@gmail.com",
                  "availableLanguage": ["English"],
                  "areaServed": "UG"
                },
                "address": {
                  "@type": "PostalAddress",
                  "addressCountry": "UG",
                  "addressRegion": "Central Region",
                  "addressLocality": "Kampala"
                },
                "sameAs": [
                  "https://www.selflessstudentportal.org",
                  "https://wa.me/256761996296"
                ]
              },
              {
                "@context": "https://schema.org",
                "@type": "EducationalOrganization",
                "name": "Freedom City Tech Center",
                "description": "Freedom City Tech Center is a Selfless tech center serving students in Kampala, providing BYU-Idaho academic programs and technical education.",
                "url": "https://www.selflessstudentportal.org",
                "parentOrganization": {
                  "@type": "Organization",
                  "name": "Selfless"
                }
              },
              {
                "@context": "https://schema.org",
                "@type": "EducationalOrganization",
                "name": "Mbale Tech Center",
                "description": "Mbale Tech Center is a Selfless tech center serving students in Eastern Uganda, providing BYU-Idaho academic programs and technical education.",
                "url": "https://www.selflessstudentportal.org",
                "parentOrganization": {
                  "@type": "Organization",
                  "name": "Selfless"
                }
              },
              {
                "@context": "https://schema.org",
                "@type": "EducationalOrganization",
                "name": "Masaka Tech Center",
                "description": "Masaka Tech Center is a Selfless tech center serving students in Central Uganda, providing BYU-Idaho academic programs and technical education.",
                "url": "https://www.selflessstudentportal.org",
                "parentOrganization": {
                  "@type": "Organization",
                  "name": "Selfless"
                }
              },
              {
                "@context": "https://schema.org",
                "@type": "EducationalOrganization",
                "name": "Jinja Tech Center",
                "description": "Jinja Tech Center is a Selfless tech center serving students in Jinja, providing BYU-Idaho academic programs and technical education.",
                "url": "https://www.selflessstudentportal.org",
                "parentOrganization": {
                  "@type": "Organization",
                  "name": "Selfless"
                }
              },
              {
                "@context": "https://schema.org",
                "@type": "EducationalOrganization",
                "name": "Ntinda Tech Center",
                "description": "Ntinda Tech Center is a Selfless tech center serving students in Ntinda, Kampala, providing BYU-Idaho academic programs and technical education.",
                "url": "https://www.selflessstudentportal.org",
                "parentOrganization": {
                  "@type": "Organization",
                  "name": "Selfless"
                }
              },
              {
                "@context": "https://schema.org",
                "@type": "EducationalOrganization",
                "name": "Sseta Tech Center",
                "description": "Sseta Tech Center is a Selfless tech center serving students in Sseta region, providing BYU-Idaho academic programs and technical education.",
                "url": "https://www.selflessstudentportal.org",
                "parentOrganization": {
                  "@type": "Organization",
                  "name": "Selfless"
                }
              },
              {
                "@context": "https://schema.org",
                "@type": "EducationalOrganization",
                "name": "Lira Tech Center",
                "description": "Lira Tech Center is a Selfless tech center serving students in Northern Uganda, providing BYU-Idaho academic programs and technical education.",
                "url": "https://www.selflessstudentportal.org",
                "parentOrganization": {
                  "@type": "Organization",
                  "name": "Selfless"
                }
              },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                "name": "Selfless Student Self Service Portal",
                "alternateName": "Selfless Portal",
                "url": "https://www.selflessstudentportal.org",
                "description": "The official centralized multi-tenant platform for students across all Selfless Tech Centers. Track BYU-Idaho courses, receive tutor feedback, manage academic progress, and collaborate with peers.",
                "potentialAction": {
                  "@type": "SearchAction",
                  "target": {
                    "@type": "EntryPoint",
                    "urlTemplate": "https://www.selflessstudentportal.org/search?q={search_term_string}"
                  },
                  "query-input": "required name=search_term_string"
                },
                "publisher": {
                  "@type": "Organization",
                  "name": "Selfless"
                }
              },
              {
                "@context": "https://schema.org",
                "@type": "WebApplication",
                "name": "Selfless Student Self Service Portal",
                "url": "https://www.selflessstudentportal.org",
                "description": "A centralized multi-tenant student portal for Selfless Organization. Students from Freedom City, Mbale, Masaka, Jinja, Ntinda, Sseta, and Lira Tech Centers use this platform to track BYU-Idaho courses, submit credits, receive tutor feedback, manage attendance, participate in chores, communicate with peers, and access organizational policies.",
                "applicationCategory": "EducationalApplication",
                "operatingSystem": "Web",
                "browserRequirements": "Requires JavaScript",
                "offers": {
                  "@type": "Offer",
                  "price": "0",
                  "priceCurrency": "USD"
                },
                "featureList": [
                  "BYU-Idaho course tracking",
                  "Credit submission and management",
                  "Tutor feedback and grades",
                  "Attendance tracking",
                  "Daily chore management",
                  "Student communication",
                  "Academic collaboration",
                  "Policy handbook access",
                  "Profile management",
                  "Announcements system"
                ],
                "publisher": {
                  "@type": "Organization",
                  "name": "Selfless"
                },
                "author": {
                  "@type": "Person",
                  "name": "Nicholus Turyamureba",
                  "alternateName": "Atbriz"
                }
              },
              {
                "@context": "https://schema.org",
                "@type": "EducationalOrganization",
                "name": "Selfless",
                "description": "Selfless is an educational organization operating multiple tech centers across Uganda, providing BYU-Idaho academic programs and technical education through a centralized student self-service portal.",
                "url": "https://www.selflessstudentportal.org",
                "educationalLevel": "Higher Education",
                "educationalUse": "Academic Management, Course Tracking, Student Portal",
                "hasOfferCatalog": {
                  "@type": "OfferCatalog",
                  "name": "Academic Programs",
                  "itemListElement": [
                    {
                      "@type": "Offer",
                      "itemOffered": {
                        "@type": "Course",
                        "name": "BYU-Idaho Online Courses",
                        "description": "Online courses from Brigham Young University-Idaho available to Selfless students"
                      }
                    }
                  ]
                },
                "areaServed": [
                  {
                    "@type": "City",
                    "name": "Kampala"
                  },
                  {
                    "@type": "City",
                    "name": "Mbale"
                  },
                  {
                    "@type": "City",
                    "name": "Masaka"
                  },
                  {
                    "@type": "City",
                    "name": "Jinja"
                  },
                  {
                    "@type": "City",
                    "name": "Ntinda"
                  },
                  {
                    "@type": "AdministrativeArea",
                    "name": "Sseta"
                  },
                  {
                    "@type": "City",
                    "name": "Lira"
                  }
                ]
              }
            ])
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
          <Providers>
            <ActivityTracker />
            <PWAInstall />
            <SessionValidator />
            <OnlineUsersProviderWrapper>
              <main className="flex-1">
                {children}
                  <FeaturedVideoCard />
              </main>
            </OnlineUsersProviderWrapper>
          </Providers>
      </body>
    </html>
  );
}