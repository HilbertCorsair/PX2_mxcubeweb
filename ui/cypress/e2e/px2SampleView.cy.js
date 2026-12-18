/* global cy, it, describe, beforeEach, expect */

// PX2 sample view gestures: a plain double-click moves the clicked point to
// the beam (no Shift), a plain mouse wheel rotates omega (+30 deg up,
// -90 deg down).
describe('PX2 sample view gestures', () => {
  beforeEach(() => {
    cy.loginWithControl();
    // Another spec may have left samples (and a mounted one); on a fresh
    // server the list is empty and "Clear sample list" is disabled.
    cy.findByText('Samples').click();
    cy.findByRole('button', { name: /Clear sample list/u }).then(($btn) => {
      if (!$btn.prop('disabled')) {
        cy.clearSamples();
      }
    });
    cy.findByRole('link', { name: /Data collection/u, hidden: true }).click();
    cy.mountSample();
    cy.findByRole('button', { name: 'Sample: test - test' }).should(
      'be.visible',
    );
  });

  it('double-click moves to beam', () => {
    cy.intercept('PUT', '**/sample_view/sample_view/move_to_beam').as(
      'moveToBeam',
    );

    cy.get('.canvas-container canvas').last().dblclick(200, 150);

    cy.wait('@moveToBeam').then(({ request }) => {
      expect(request.body.x).to.be.a('number');
      expect(request.body.y).to.be.a('number');
    });
  });

  it('mouse wheel rotates omega', () => {
    cy.intercept('PUT', '**/diffractometer.omega/set_value').as('setOmega');

    cy.get('#MotorInput_omega').select('value');
    cy.get('input[type="number"]')
      .first()
      .invoke('val')
      .then((value) => {
        const omega = Number(value);

        // The demo omega starts anywhere within its limits (0 to 360):
        // scroll the way that stays inside them. Up: +30 deg, down: -90 deg
        const up = omega + 30 <= 360;

        cy.get('.canvas-container canvas')
          .last()
          .trigger('wheel', { deltaY: up ? -100 : 100 });
        cy.wait('@setOmega').then(({ request }) => {
          expect(request.body.value).to.be.closeTo(
            up ? omega + 30 : omega - 90,
            0.01,
          );
        });
      });
  });
});
