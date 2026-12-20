import React from "react";
import { useLocation } from "react-router";
import { isWithin, type MenuLink } from "~/shared/ui/SideMenu/menuLinks";
import { SideMenuGroup } from "~/shared/ui/SideMenu/SideMenuGroup";
import { SideMenuRow } from "~/shared/ui/SideMenu/SideMenuRow";

type Props = {
  links: MenuLink[];
  label?: string;
};

export function SideMenuLinks({ links, label }: Props) {
  const { pathname } = useLocation();

  return (
    <SideMenuGroup label={label}>
      {links.map((link) => (
        <SideMenuRow
          key={link.href}
          label={link.label}
          to={link.href}
          icon={link.icon}
          badge={link.badge}
          isCurrent={isWithin(pathname, link.href)}
          replace={true}
        />
      ))}
    </SideMenuGroup>
  );
}
