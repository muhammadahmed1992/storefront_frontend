import Container from "@/components/ui/Container";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { fadeIn } from "@/lib/animations";
import { footerColumns } from "@/lib/home-data";

export default function Footer() {
  return (
    <footer className="bg-neutral-100 border-t">
      <Container>
        <RevealGroup
          className="py-10 grid gap-6 grid-cols-2 sm:py-12 sm:gap-5 md:grid-cols-4 lg:grid-cols-5"
          stagger={0.06}
          amount={0.1}
        >
          {footerColumns.map((column) => (
            <RevealItem key={column.title} variants={fadeIn}>
              <h6 className="mb-3">{column.title}</h6>
              <ul className="flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link}>
                    <a
                      href="#"
                      className="text-secondary no-underline hover:underline hover:text-neutral-700 transition-colors duration-150"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
      <hr className="my-0 w-full border-0 border-t border-[#85858a] opacity-25" />
      <section className="text-center py-6">
        <p className="text-sm text-secondary">
          Copyright © 1995-2025 Ecommerce-ui Inc. All Rights Reserved
        </p>
      </section>
    </footer>
  );
}
